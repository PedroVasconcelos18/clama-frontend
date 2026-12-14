import { z } from "zod";
import { isValidCpfOrCnpj } from "@/lib/validators/cpfCnpj";

// O clamor (texto, tema e o aceite da política) vem do rascunho; aqui só os dados da entrega.
export const pedidoSchema = z.object({
  nome: z
    .string()
    .trim() // só espaços não é nome
    .min(2, "Diga como podemos te chamar. Usamos seu nome na oração.")
    .max(120, "Nome muito longo."),
  email: z.string().email("Precisamos de um e-mail válido para entregar sua oração."),
  cpf_cnpj: z
    .string()
    .min(1, "Por favor, digite seu CPF ou CNPJ.")
    .refine(
      (v) => {
        const digits = v.replace(/\D/g, "");
        return digits.length === 11 || digits.length === 14;
      },
      { message: "CPF deve ter 11 dígitos ou CNPJ deve ter 14 dígitos." },
    )
    .refine(isValidCpfOrCnpj, {
      message: "CPF ou CNPJ inválido — confira os dígitos.",
    })
    .transform((v) => v.replace(/\D/g, "")), // sem máscara no envio
});

export type PedidoFormInput = z.input<typeof pedidoSchema>;
export type PedidoFormData = z.output<typeof pedidoSchema>;
