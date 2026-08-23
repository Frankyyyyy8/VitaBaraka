/** HTTP adapter for auth/profile requests; business rules stay in MemberService. */
import { NextFunction, Response } from "express";
import { ExtendedRequest } from "../libs/types/common";
import MemberService, { MemberInput } from "../models/Member.service";
import AuthService from "../models/Auth.service";
import { config } from "../libs/config";
import fs from "fs/promises";
import path from "path";

const members = new MemberService(), auth = new AuthService();
const cookieOptions = { httpOnly: true, secure: config.nodeEnv === "production", sameSite: "lax" as const, maxAge: 7 * 24 * 3600 * 1000 };

export const signup = async (req: ExtendedRequest, res: Response, next: NextFunction) => { try { const member = await members.signup(req.body as MemberInput); const accessToken = auth.createToken(member as never); res.cookie("accessToken", accessToken, cookieOptions).status(201).json({ member, accessToken }); } catch (e) { next(e); } };
export const login = async (req: ExtendedRequest, res: Response, next: NextFunction) => { try { const member = await members.login(req.body.memberNick, req.body.memberPassword); const accessToken = auth.createToken(member as never); res.cookie("accessToken", accessToken, cookieOptions).json({ member, accessToken }); } catch (e) { next(e); } };
export const logout = (_req: ExtendedRequest, res: Response) => { res.clearCookie("accessToken", cookieOptions).json({ logout: true }); };
export const current = async (req: ExtendedRequest, res: Response, next: NextFunction) => { try { res.json(await members.getMemberDetail(req.member!._id)); } catch (e) { next(e); } };
const removeStoredMemberImage = async (imagePath?: string) => {
  if (!imagePath?.startsWith("/uploads/members/")) return;
  const memberUploadRoot = path.resolve("uploads", "members");
  const filePath = path.resolve(memberUploadRoot, path.basename(imagePath));
  if (path.dirname(filePath) !== memberUploadRoot) return;
  try {
    await fs.unlink(filePath);
  } catch {
    // Cleanup is best-effort: a filesystem issue must not undo a saved profile.
  }
};

export const update = async (req: ExtendedRequest, res: Response, next: NextFunction) => {
  const uploadedImage = req.file
    ? `/uploads/members/${req.file.filename}`
    : undefined;
  try {
    const current = uploadedImage
      ? await members.getMemberDetail(req.member!._id)
      : null;
    const updated = await members.updateProfile(
      req.member!._id,
      req.body,
      uploadedImage,
    );
    if (uploadedImage && current?.memberImage)
      await removeStoredMemberImage(current.memberImage);
    res.json(updated);
  } catch (error) {
    // A failed database update must not leave a newly uploaded orphan file.
    if (uploadedImage) await removeStoredMemberImage(uploadedImage);
    next(error);
  }
};

export const removeImage = async (
  req: ExtendedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const current = await members.getMemberDetail(req.member!._id);
    const updated = await members.removeProfileImage(req.member!._id);
    await removeStoredMemberImage(current.memberImage);
    res.json(updated);
  } catch (error) {
    next(error);
  }
};

export const changePassword = async (
  req: ExtendedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    res.json(
      await members.changePassword(
        req.member!._id,
        req.body.currentPassword,
        req.body.newPassword,
      ),
    );
  } catch (error) {
    next(error);
  }
};
