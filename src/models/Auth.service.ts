/** JWT service isolates token creation and verification from HTTP controllers. */
import jwt, { SignOptions } from "jsonwebtoken";
import { config } from "../libs/config";
import { TokenMember } from "../libs/types/common";

class AuthService {
  createToken(member: TokenMember): string {
    // Store only identity and role data; never place passwords or private profiles in JWTs.
    const payload = { _id: member._id.toString(), memberNick: member.memberNick, memberType: member.memberType };
    return jwt.sign(payload, config.jwtSecret, { expiresIn: config.jwtExpiresIn } as SignOptions);
  }

  checkAuth(token: string): TokenMember {
    // verify checks signature and expiry, throwing when a token is altered or expired.
    return jwt.verify(token, config.jwtSecret) as TokenMember;
  }
}
export default AuthService;
