/** Types shared by authentication middleware and protected controllers. */
import { Request } from "express";

export interface TokenMember {
  _id: string;
  memberNick: string;
  memberType: string;
}

export interface ExtendedRequest extends Request {
  // Added by verifyAuth after the JWT signature and expiry are verified.
  member?: TokenMember;
}
