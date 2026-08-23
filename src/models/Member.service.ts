/** Member business logic: validation, password security, login, and safe profile updates. */
import bcrypt from "bcryptjs";
import MemberModel from "../schema/Member.model";
import AppError, { HttpCode, Message } from "../libs/Errors";
import { MemberStatus } from "../libs/enums/member.enum";

export interface MemberInput { memberNick: string; memberPhone: string; memberPassword: string; memberAddress?: string }
export interface ProfileInput { memberNick?: string; memberPhone?: string; memberAddress?: string }

class MemberService {
  async signup(input: MemberInput) {
    // Validate required input before doing expensive hashing or database work.
    if (!input.memberNick || !input.memberPhone || !input.memberPassword || input.memberPassword.length < 6)
      throw new AppError(HttpCode.BAD_REQUEST, Message.MEMBER_DETAILS_REQUIRED);
    try {
      // Cost factor 12 deliberately makes stolen password hashes expensive to guess.
      const memberPassword = await bcrypt.hash(input.memberPassword, 12);
      const result = (await MemberModel.create({ ...input, memberPassword })).toObject();
      // Never return even a hashed password to a client.
      delete (result as Partial<typeof result>).memberPassword;
      return result;
    } catch (error) {
      // MongoDB code 11000 means a unique nickname or phone already exists.
      if ((error as { code?: number }).code === 11000) throw new AppError(HttpCode.CONFLICT, Message.MEMBER_IDENTITY_IN_USE);
      throw error;
    }
  }

  async login(memberNick: string, password: string) {
    // Password is select:false in the schema, so login explicitly requests it.
    const member = await MemberModel.findOne({ memberNick, memberStatus: { $ne: MemberStatus.DELETED } }).select("+memberPassword");
    // bcrypt.compare hashes the submitted password and safely compares hashes.
    if (!member || !(await bcrypt.compare(password || "", member.memberPassword)))
      throw new AppError(HttpCode.UNAUTHORIZED, Message.INVALID_CREDENTIALS);
    if (member.memberStatus === MemberStatus.BLOCKED) throw new AppError(HttpCode.FORBIDDEN, Message.MEMBER_BLOCKED);
    // Convert the Mongoose document into a plain response object and remove its password.
    const result = member.toObject();
    delete (result as Partial<typeof result>).memberPassword;
    return result;
  }

  async getMemberDetail(id: string) {
    const member = await MemberModel.findById(id);
    if (!member) throw new AppError(HttpCode.NOT_FOUND, Message.MEMBER_NOT_FOUND);
    return member;
  }

  async updateProfile(id: string, input: ProfileInput, memberImage?: string) {
    // Build the update explicitly so role, status, points, and image paths cannot be forged.
    const update: ProfileInput & { memberImage?: string } = {};
    if (input.memberNick !== undefined) update.memberNick = String(input.memberNick).trim();
    if (input.memberPhone !== undefined) update.memberPhone = String(input.memberPhone).trim();
    if (input.memberAddress !== undefined) update.memberAddress = String(input.memberAddress).trim();
    if (memberImage !== undefined) update.memberImage = memberImage;

    if (
      (input.memberNick !== undefined && !update.memberNick) ||
      (input.memberPhone !== undefined && !update.memberPhone)
    )
      throw new AppError(HttpCode.BAD_REQUEST, Message.PROFILE_DETAILS_REQUIRED);
    if ((update.memberAddress?.length || 0) > 300)
      throw new AppError(HttpCode.BAD_REQUEST, Message.PROFILE_ADDRESS_TOO_LONG);

    try {
      const member = await MemberModel.findByIdAndUpdate(id, update, {
        new: true,
        runValidators: true,
      });
      if (!member) throw new AppError(HttpCode.NOT_FOUND, Message.MEMBER_NOT_FOUND);
      return member;
    } catch (error) {
      if ((error as { code?: number }).code === 11000)
        throw new AppError(HttpCode.CONFLICT, Message.MEMBER_IDENTITY_IN_USE);
      throw error;
    }
  }

  async removeProfileImage(id: string) {
    const member = await MemberModel.findByIdAndUpdate(
      id,
      { memberImage: "" },
      { new: true },
    );
    if (!member) throw new AppError(HttpCode.NOT_FOUND, Message.MEMBER_NOT_FOUND);
    return member;
  }

  async changePassword(id: string, currentPassword: string, newPassword: string) {
    if (!newPassword || newPassword.length < 8)
      throw new AppError(HttpCode.BAD_REQUEST, Message.NEW_PASSWORD_TOO_SHORT);

    const member = await MemberModel.findById(id).select("+memberPassword");
    if (!member) throw new AppError(HttpCode.NOT_FOUND, Message.MEMBER_NOT_FOUND);
    if (!(await bcrypt.compare(currentPassword || "", member.memberPassword)))
      throw new AppError(HttpCode.UNAUTHORIZED, Message.CURRENT_PASSWORD_INCORRECT);
    if (await bcrypt.compare(newPassword, member.memberPassword))
      throw new AppError(HttpCode.BAD_REQUEST, Message.NEW_PASSWORD_MUST_DIFFER);

    member.memberPassword = await bcrypt.hash(newPassword, 12);
    await member.save();
    return { message: Message.PASSWORD_UPDATED };
  }
}
export default MemberService;
