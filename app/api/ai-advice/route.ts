import { GoogleGenerativeAI } from "@google/generative-ai";

import { auth } from "@/auth";
import {
  asksForUnsupportedAdvice,
  buildPlannerContext,
  buildSafetyPrompt,
} from "@/features/finance/ai/context";
import { aiAdviceRequestSchema } from "@/features/finance/validation/schemas";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json(
      { error: "Iniciá sesión con Google para pedir orientación." },
      { status: 401 },
    );
  }

  const parsed = aiAdviceRequestSchema.safeParse(await request.json());
  if (!parsed.success) {
    return Response.json(
      { error: "Revisá la consulta para la orientación." },
      { status: 400 },
    );
  }

  if (asksForUnsupportedAdvice(parsed.data.question)) {
    return Response.json({
      advice:
        "No puedo dar asesoramiento profesional de inversión, fiscal, legal ni prometer resultados garantizados. Sí puedo ayudarte a comparar alternativas de presupuesto, presión de deudas y momento de compras usando los datos de tu planificador.",
    });
  }

  const context = await buildPlannerContext(session.user.id, parsed.data.month);
  if (!process.env.GEMINI_API_KEY) {
    return Response.json({
      advice: `Gemini todavía no está configurado. Según el resumen de tu planificador (${context.hash.slice(0, 12)}), priorizá primero las obligaciones necesarias, después el avance de deudas y luego las compras de alta prioridad solo si el saldo libre se mantiene positivo.`,
    });
  }

  const client = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  const model = client.getGenerativeModel({ model: "gemini-1.5-flash" });
  const result = await model.generateContent(
    buildSafetyPrompt(parsed.data.question, context.summary),
  );

  return Response.json({ advice: result.response.text() });
}
