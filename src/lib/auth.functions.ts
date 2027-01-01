import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { emailFromPhone, isValidTanzanianPhone, normalizePhone } from "./payment-rules";

const registerInput = z.object({
  fullName: z.string().trim().min(3, "Andika jina kamili.").max(100),
  phone: z.string().trim().min(9),
  password: z.string().min(6, "Password lazima iwe angalau herufi 6.").max(72),
});

export const registerUser = createServerFn({ method: "POST" })
  .inputValidator((input) => registerInput.parse(input))
  .handler(async ({ data }) => {
    const phone = normalizePhone(data.phone);
    if (!isValidTanzanianPhone(phone)) {
      return { ok: false, message: "Andika namba ya simu ya Tanzania, mfano 0712 345 678." };
    }
    const { getAdminClient } = await import("./supabase.server");
    const { error } = await getAdminClient().auth.admin.createUser({
      email: emailFromPhone(phone),
      password: data.password,
      email_confirm: true,
      user_metadata: { full_name: data.fullName, phone },
    });
    if (error) {
      const message = error.message.toLowerCase().includes("already")
        ? "Namba hii tayari ina akaunti. Tafadhali ingia."
        : "Usajili haujakamilika. Jaribu tena au wasiliana na admin.";
      return { ok: false, message };
    }
    return { ok: true, message: "Akaunti imeundwa. Sasa unaweza kuingia." };
  });
