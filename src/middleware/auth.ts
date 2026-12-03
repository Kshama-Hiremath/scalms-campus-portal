import { Request, Response, NextFunction } from 'express';
import { adminAuth } from '../lib/firebase-admin.ts';
import { DecodedIdToken } from 'firebase-admin/auth';
import jwt from 'jsonwebtoken';
import { db } from '../db/index.ts';
import { users } from '../db/schema.ts';
import { eq } from 'drizzle-orm';

const JWT_SECRET = process.env.JWT_SECRET || 'scalms-secure-jwt-token-secret-college-campus-key-2026';

export interface AuthUser {
  id: number;
  email: string;
  name: string;
  role: string;
  departmentId?: number | null;
  uid?: string | null;
}

export interface AuthRequest extends Request {
  user?: AuthUser;
}

// Signs internal JWT token for standard login session
export function generateToken(user: AuthUser): string {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      departmentId: user.departmentId,
      uid: user.uid,
    },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

// Authentication middleware accepting either internal JWT or Firebase ID token
export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized: Missing or malformed token' });
  }

  const token = authHeader.split('Bearer ')[1].trim();

  // Try internal JWT first
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as AuthUser;
    req.user = decoded;
    return next();
  } catch {
    // If not local JWT, attempt Firebase ID Token verification
    try {
      const decodedFirebase: DecodedIdToken = await adminAuth.verifyIdToken(token);
      
      // Look up user in database by uid or email
      let [existingUser] = await db
        .select()
        .from(users)
        .where(eq(users.uid, decodedFirebase.uid));

      if (!existingUser && decodedFirebase.email) {
        [existingUser] = await db
          .select()
          .from(users)
          .where(eq(users.email, decodedFirebase.email));
      }

      if (!existingUser) {
        // Auto-provision user with default STAFF role
        const [newUser] = await db
          .insert(users)
          .values({
            uid: decodedFirebase.uid,
            email: decodedFirebase.email || `${decodedFirebase.uid}@campus.edu`,
            name: decodedFirebase.name || 'Campus Member',
            role: 'STAFF',
            status: 'ACTIVE',
          })
          .returning();
        existingUser = newUser;
      }

      req.user = {
        id: existingUser.id,
        email: existingUser.email,
        name: existingUser.name,
        role: existingUser.role,
        departmentId: existingUser.departmentId,
        uid: existingUser.uid,
      };

      return next();
    } catch (firebaseErr) {
      console.error('Authentication verification failed:', firebaseErr);
      return res.status(401).json({ error: 'Unauthorized: Invalid or expired token' });
    }
  }
};

// Role-based Access Control (RBAC) middleware
export const requireRoles = (allowedRoles: string[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    if (!allowedRoles.includes(req.user.role) && req.user.role !== 'SUPER_ADMIN') {
      return res.status(403).json({
        error: `Forbidden: Access restricted to roles [${allowedRoles.join(', ')}]`,
      });
    }

    next();
  };
};
