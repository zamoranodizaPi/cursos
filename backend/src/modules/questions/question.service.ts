import { Prisma } from "@prisma/client";
import { HttpError } from "../../lib/http.js";
import { prisma } from "../../lib/prisma.js";

function formatQuestionPrompt(prompt: string) {
  const text = prompt
    .trim()
    .replace(/^¿\s*/, "")
    .replace(/\s*\?$/, "")
    .replace(/\s*\.$/, "")
    .trim();

  return `¿${text}?`;
}

type BankInput = {
  courseId?: string;
  name: string;
  category?: string;
  topic?: string;
};

type QuestionInput = {
  bankId?: string;
  bank?: BankInput;
  type: "multiple_choice" | "true_false" | "numeric";
  prompt: string;
  explanation?: string;
  difficulty: "basic" | "intermediate" | "advanced";
  weight: number;
  options: { labelText: string; isCorrect: boolean }[];
};

export class QuestionService {
  list(courseId?: string) {
    return prisma.question.findMany({
      where: courseId ? { bank: { courseId } } : undefined,
      orderBy: { updatedAt: "desc" },
      include: {
        bank: true,
        options: { orderBy: { position: "asc" } }
      }
    });
  }

  async create(input: QuestionInput) {
    const bankId = await this.resolveBank(input.bankId, input.bank);
    this.validateOptions(input.type, input.options);

    return prisma.question.create({
      data: {
        bankId,
        type: input.type,
        prompt: formatQuestionPrompt(input.prompt),
        explanation: input.explanation,
        difficulty: input.difficulty,
        weight: new Prisma.Decimal(input.weight),
        options: {
          create: input.options.map((option, index) => ({
            labelText: option.labelText,
            isCorrect: option.isCorrect,
            position: index + 1
          }))
        }
      },
      include: { bank: true, options: { orderBy: { position: "asc" } } }
    });
  }

  async update(id: string, input: Omit<QuestionInput, "bankId">) {
    const existing = await prisma.question.findUnique({
      where: { id },
      include: { bank: true }
    });
    if (!existing) throw new HttpError(404, "Question not found");

    const bankId = input.bank
      ? await this.resolveBank(undefined, input.bank)
      : existing.bankId;

    this.validateOptions(input.type, input.options);

    await prisma.questionOption.deleteMany({ where: { questionId: id } });
    return prisma.question.update({
      where: { id },
      data: {
        bankId,
        type: input.type,
        prompt: formatQuestionPrompt(input.prompt),
        explanation: input.explanation,
        difficulty: input.difficulty,
        weight: new Prisma.Decimal(input.weight),
        version: { increment: 1 },
        options: {
          create: input.options.map((option, index) => ({
            labelText: option.labelText,
            isCorrect: option.isCorrect,
            position: index + 1
          }))
        }
      },
      include: { bank: true, options: { orderBy: { position: "asc" } } }
    });
  }

  private validateOptions(type: QuestionInput["type"], options: QuestionInput["options"]) {
    if (type !== "numeric" && !options.some((option) => option.isCorrect)) {
      throw new HttpError(400, "At least one correct option is required");
    }

    if (type === "numeric" && options.filter((option) => option.isCorrect).length !== 1) {
      throw new HttpError(400, "Numeric questions require exactly one correct numeric answer");
    }
  }

  private async resolveBank(bankId?: string, bank?: BankInput) {
    if (bankId) {
      const existing = await prisma.questionBank.findUnique({ where: { id: bankId } });
      if (!existing) throw new HttpError(404, "Question bank not found");
      return existing.id;
    }

    if (!bank) throw new HttpError(400, "bankId or bank data is required");

    if (bank.courseId) {
      const course = await prisma.course.findFirst({ where: { id: bank.courseId, deletedAt: null } });
      if (!course) throw new HttpError(404, "Course not found");
    }

    const existing = await prisma.questionBank.findFirst({
      where: {
        name: bank.name,
        courseId: bank.courseId || null
      }
    });
    if (existing) return existing.id;

    const created = await prisma.questionBank.create({
      data: {
        courseId: bank.courseId,
        name: bank.name,
        category: bank.category,
        topic: bank.topic
      }
    });
    return created.id;
  }
}
