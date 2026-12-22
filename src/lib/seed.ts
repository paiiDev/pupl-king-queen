import { prisma } from "./db";

let seedPromise: Promise<void> | null = null;

export async function ensureSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = runSeed().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  return seedPromise;
}

async function runSeed(): Promise<void> {
  const settingCount = await prisma.eventSetting.count();
  if (settingCount === 0) {
    await prisma.eventSetting.create({
      data: {
        eventTitle: "University Fresher Welcome 2026",
        isVotingOpen: true,
        showResults: false,
      },
    });
  }

  const contestantCount = await prisma.contestant.count();
  if (contestantCount === 0) {
    await prisma.contestant.createMany({
      data: [
        {
          number: 1,
          name: "Aung Kyaw Zin",
          division: "Male",
          major: "Computer Science",
          bio: "Passionate about AI, basketball, and campus tech communities.",
          imageUrl: "/images/male-1.svg",
          voteCount: 0,
        },
        {
          number: 2,
          name: "Min Khant Thu",
          division: "Male",
          major: "Civil Engineering",
          bio: "Structural design enthusiast, acoustic guitarist, and volunteer.",
          imageUrl: "/images/male-2.svg",
          voteCount: 0,
        },
        {
          number: 3,
          name: "Htet Wai Yan",
          division: "Male",
          major: "Electrical Power Engineering",
          bio: "Robotics club lead who loves photography and badminton.",
          imageUrl: "/images/male-3.svg",
          voteCount: 0,
        },
        {
          number: 4,
          name: "Sai Nyi Nyi",
          division: "Male",
          major: "Mechanical Engineering",
          bio: "Motorsport fan, debate speaker, and fresher mentor.",
          imageUrl: "/images/male-4.svg",
          voteCount: 0,
        },
        {
          number: 1,
          name: "Su Myat Noe",
          division: "Female",
          major: "Computer Science",
          bio: "UI/UX designer, traditional dancer, and coding club organizer.",
          imageUrl: "/images/female-1.svg",
          voteCount: 0,
        },
        {
          number: 2,
          name: "Hnin Wai Lwin",
          division: "Female",
          major: "Architecture",
          bio: "Sketch artist, sustainable design advocate, and choir member.",
          imageUrl: "/images/female-2.svg",
          voteCount: 0,
        },
        {
          number: 3,
          name: "Aye Chan Myae",
          division: "Female",
          major: "Information Technology",
          bio: "Cybersecurity learner, pianist, and student council representative.",
          imageUrl: "/images/female-3.svg",
          voteCount: 0,
        },
        {
          number: 4,
          name: "Nang Kham Htwe",
          division: "Female",
          major: "Electronic Engineering",
          bio: "IoT tinkerer, marathon runner, and cultural event host.",
          imageUrl: "/images/female-4.svg",
          voteCount: 0,
        },
      ],
    });
  }

  const codeCount = await prisma.voterCode.count();
  if (codeCount === 0) {
    const demoCodes = Array.from({ length: 10 }, (_, i) => ({
      code: `UNI-${String(i + 1).padStart(3, "0")}`,
    }));
    await prisma.voterCode.createMany({ data: demoCodes });
  }
}
