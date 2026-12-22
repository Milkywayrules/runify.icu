import { z } from "zod";
import { PageQuery } from "./common";

export const ROLES = ["runner", "race_admin", "platform_super_admin"] as const;
export const Role = z.enum(ROLES);
export type Role = z.infer<typeof Role>;

export const Me = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  roles: z.array(Role),
});
export type Me = z.infer<typeof Me>;

/** Ways to sign in next to email, depending on how the server is set up. */
export const SignInOptions = z.object({ google: z.boolean() });
export type SignInOptions = z.infer<typeof SignInOptions>;

export const UserListQuery = PageQuery.extend({
  q: z.string().trim().max(120).optional(),
  role: Role.optional(),
});
export const SetRoles = z.object({ roles: z.array(Role).max(ROLES.length) });

export const UserSummary = Me.extend({ emailVerified: z.boolean(), createdAt: z.string() });
export type UserSummary = z.infer<typeof UserSummary>;

/** Platform switches a super-admin can flip. */
export const PlatformSettings = z.object({
  signupsEnabled: z.boolean(),
  suggestionsEnabled: z.boolean(),
});
export type PlatformSettings = z.infer<typeof PlatformSettings>;
export const DEFAULT_PLATFORM_SETTINGS: PlatformSettings = {
  signupsEnabled: true,
  suggestionsEnabled: true,
};
