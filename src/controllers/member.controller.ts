/** HTTP adapter for auth/profile requests; business rules stay in MemberService. */
import { NextFunction, Response } from "express";
import { ExtendedRequest } from "../libs/types/common";
import MemberService, { MemberInput } from "../models/Member.service";
import AuthService from "../models/Auth.service";
import { config } from "../libs/config";

const members = new MemberService(), auth = new AuthService();
const cookieOptions = { httpOnly: true, secure: config.nodeEnv === "production", sameSite: "lax" as const, maxAge: 7 * 24 * 3600 * 1000 };

export const signup = async (req: ExtendedRequest, res: Response, next: NextFunction) => { try { const member = await members.signup(req.body as MemberInput); const accessToken = auth.createToken(member as never); res.cookie("accessToken", accessToken, cookieOptions).status(201).json({ member, accessToken }); } catch (e) { next(e); } };
export const login = async (req: ExtendedRequest, res: Response, next: NextFunction) => { try { const member = await members.login(req.body.memberNick, req.body.memberPassword); const accessToken = auth.createToken(member as never); res.cookie("accessToken", accessToken, cookieOptions).json({ member, accessToken }); } catch (e) { next(e); } };
export const logout = (_req: ExtendedRequest, res: Response) => { res.clearCookie("accessToken", cookieOptions).json({ logout: true }); };
export const current = async (req: ExtendedRequest, res: Response, next: NextFunction) => { try { res.json(await members.getMemberDetail(req.member!._id)); } catch (e) { next(e); } };
export const update = async (req: ExtendedRequest, res: Response, next: NextFunction) => { try { if (req.file) req.body.memberImage = `/uploads/members/${req.file.filename}`; res.json(await members.updateMember(req.member!._id, req.body)); } catch (e) { next(e); } };
