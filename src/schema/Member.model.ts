/** Member persistence rules: identity, roles, statuses, defaults, and password hiding. */
import mongoose, { Schema } from "mongoose";
import { MemberStatus, MemberType } from "../libs/enums/member.enum";

const memberSchema = new Schema({
  memberNick: { type: String, required: true, unique: true, trim: true, minlength: 3 },
  memberPhone: { type: String, required: true, unique: true, trim: true },
  // select:false prevents password hashes from appearing in normal database queries.
  memberPassword: { type: String, required: true, minlength: 6, select: false },
  memberAddress: { type: String, trim: true, default: "" },
  memberType: { type: String, enum: MemberType, default: MemberType.USER },
  memberStatus: { type: String, enum: MemberStatus, default: MemberStatus.ACTIVE },
  memberImage: { type: String, default: "" },
  memberPoints: { type: Number, default: 0, min: 0 },
}, { timestamps: true, versionKey: false });

export default mongoose.model("Member", memberSchema);
