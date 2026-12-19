import { Uuid } from "@runify/validation";
import { z } from "zod";

export const IdParam = z.object({ id: Uuid });
