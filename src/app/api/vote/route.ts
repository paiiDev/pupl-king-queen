import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import {
  isValidTitleForDivision,
  TITLE_TO_USED_FIELD,
} from "@/lib/award-titles";

export async function POST(request: NextRequest) {
  try {
    await ensureSeeded();
    const body = await request.json();
    const contestantId = Number(body?.contestantId);
    const category = typeof body?.category === "string" ? body.category.trim() : "";
    const rawCode = typeof body?.voterCode === "string" ? body.voterCode.trim().toUpperCase() : "";

    if (!Number.isInteger(contestantId) || contestantId <= 0 || !category || !rawCode) {
      return NextResponse.json(
        { success: false, message: "Contestant, award title, and voter code are required." },
        { status: 400 }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      const settings = await tx.eventSetting.findFirst();
      if (!settings || !settings.isVotingOpen) {
        return {
          status: 403,
          message: "Voting is currently closed.",
        };
      }

      const contestant = await tx.contestant.findUnique({
        where: { id: contestantId },
      });
      if (!contestant) {
        return {
          status: 404,
          message: "Contestant not found.",
        };
      }

      if (!isValidTitleForDivision(category, contestant.division)) {
        return {
          status: 400,
          message: `"${category}" is not a valid award title for the ${contestant.division} division.`,
        };
      }

      const voterCode = await tx.voterCode.findUnique({
        where: { code: rawCode },
      });
      if (!voterCode) {
        return {
          status: 404,
          message: "Invalid voter code. Please check your code and try again.",
        };
      }

      const usedField = TITLE_TO_USED_FIELD[category];
      if (voterCode[usedField]) {
        return {
          status: 409,
          message: `This voter code has already been used to vote for ${category}.`,
        };
      }

      const existingVoteForContestant = await tx.vote.findFirst({
        where: {
          voterCodeId: voterCode.id,
          contestantId: contestant.id,
        },
      });
      if (existingVoteForContestant) {
        return {
          status: 409,
          message: `This voter code has already voted for ${contestant.name} (${existingVoteForContestant.category}). You cannot vote for the same contestant in another title.`,
        };
      }

      await tx.vote.create({
        data: {
          voterCodeId: voterCode.id,
          contestantId: contestant.id,
          category,
        },
      });

      await tx.voterCode.update({
        where: { id: voterCode.id },
        data: { [usedField]: true },
      });

      await tx.contestant.update({
        where: { id: contestant.id },
        data: { voteCount: { increment: 1 } },
      });

      return {
        status: 200,
        message: `Your vote for ${contestant.name} (${category}) has been recorded!`,
      };
    });

    return NextResponse.json(
      { success: result.status === 200, message: result.message },
      { status: result.status }
    );
  } catch (error) {
    console.error("Vote error:", error);
    return NextResponse.json(
      { success: false, message: "An error occurred while recording your vote." },
      { status: 500 }
    );
  }
}
