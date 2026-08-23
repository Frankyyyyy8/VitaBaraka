/** Enums prevent inconsistent free-form role and status strings in MongoDB. */
export enum MemberType { USER = "USER", ADMIN = "ADMIN" }
export enum MemberStatus { ACTIVE = "ACTIVE", BLOCKED = "BLOCKED", DELETED = "DELETED" }
