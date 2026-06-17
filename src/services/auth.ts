import * as Crypto from 'expo-crypto';
import { SignJWT, jwtVerify } from 'jose';
import { StorageService } from './storage';

const ALGORITHM = 'HS256';

export class AuthService {
  static async generateSecretKey(): Promise<string> {
    const randomBytes = await Crypto.getRandomBytesAsync(32);
    return Array.from(new Uint8Array(randomBytes))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }

  static async generateJWT(): Promise<string> {
    try {
      let secretKey = await StorageService.getItem('secretKey');

      if (!secretKey) {
        secretKey = await this.generateSecretKey();
        await StorageService.setItem('secretKey', secretKey);
      }

      const secret = new TextEncoder().encode(secretKey);
      const userID = await StorageService.getItem('UUID') || 'user';

      const token = await new SignJWT({ userID })
        .setProtectedHeader({ alg: ALGORITHM })
        .setIssuedAt()
        .setExpirationTime('24h')
        .sign(secret);

      return token;
    } catch (error) {
      console.error('JWT generation error:', error);
      throw error;
    }
  }

  static async verifyJWT(token: string): Promise<boolean> {
    try {
      const secretKey = await StorageService.getItem('secretKey');

      if (!secretKey) {
        console.log('Secret key not found');
        return false;
      }

      const secret = new TextEncoder().encode(secretKey);
      await jwtVerify(token, secret);

      return true;
    } catch (error) {
      console.error('JWT verification error:', error);
      return false;
    }
  }

  static async validatePassword(password: string): Promise<boolean> {
    try {
      const savedPass = await StorageService.getItem('TR_PASS');
      return password === savedPass;
    } catch (error) {
      console.error('Password validation error:', error);
      return false;
    }
  }
}
