import type { Role } from "@prisma/client";

export const ROLE_LABEL: Record<Role, string> = { CLIENT: "相談者", SUPPORTER: "先生", OPS: "運営" };
