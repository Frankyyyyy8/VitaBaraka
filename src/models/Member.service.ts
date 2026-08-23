/** Member business logic: validation, password security, login, and safe profile updates. */
import bcrypt from "bcryptjs";
import MemberModel from "../schema/Member.model";
import AppError, { HttpCode } from "../libs/Errors";
import { MemberStatus } from "../libs/enums/member.enum";

export interface MemberInput { memberNick: string; memberPhone: string; memberPassword: string; memberAddress?: string }

class MemberService {
  async signup(input: MemberInput) {
    // Validate required input before doing expensive hashing or database work.
    if (!input.memberNick || !input.memberPhone || !input.memberPassword || input.memberPassword.length < 6)
      throw new AppError(HttpCode.BAD_REQUEST, "Nick, phone and a password of at least 6 characters are required");
    try {
      // Cost factor 12 deliberately makes stolen password hashes expensive to guess.
      const memberPassword = await bcrypt.hash(input.memberPassword, 12);
      const result = (await MemberModel.create({ ...input, memberPassword })).toObject();
      // Never return even a hashed password to a client.
      delete (result as Partial<typeof result>).memberPassword;
      return result;
    } catch (error) {
      // MongoDB code 11000 means a unique nickname or phone already exists.
      if ((error as { code?: number }).code === 11000) throw new AppError(HttpCode.CONFLICT, "Nick or phone is already in use");
      throw error;
    }
  }

  async login(memberNick: string, password: string) {
    // Password is select:false in the schema, so login explicitly requests it.
    const member = await MemberModel.findOne({ memberNick, memberStatus: { $ne: MemberStatus.DELETED } }).select("+memberPassword");
    // bcrypt.compare hashes the submitted password and safely compares hashes.
    if (!member || !(await bcrypt.compare(password || "", member.memberPassword)))
      throw new AppError(HttpCode.UNAUTHORIZED, "Invalid nick or password");
    if (member.memberStatus === MemberStatus.BLOCKED) throw new AppError(HttpCode.FORBIDDEN, "Member is blocked");
    // Convert the Mongoose document into a plain response object and remove its password.
    const result = member.toObject();
    delete (result as Partial<typeof result>).memberPassword;
    return result;
  }

  async getMemberDetail(id: string) {
    const member = await MemberModel.findById(id);
    if (!member) throw new AppError(HttpCode.NOT_FOUND, "Member not found");
    return member;
  }

  async updateMember(id: string, input: Record<string, unknown>) {
    // Whitelisting prevents users from promoting themselves or changing points/status.
    const allowed = ["memberNick", "memberPhone", "memberAddress", "memberImage"];
    const update = Object.fromEntries(Object.entries(input).filter(([key]) => allowed.includes(key)));
    // `new` returns the updated record; `runValidators` applies schema rules to updates.
    const member = await MemberModel.findByIdAndUpdate(id, update, { new: true, runValidators: true });
    if (!member) throw new AppError(HttpCode.NOT_FOUND, "Member not found");
    return member;
  }
}
export default MemberService;
