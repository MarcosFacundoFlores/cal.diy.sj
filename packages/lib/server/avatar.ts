import { prisma } from "@calcom/prisma";
import { v4 as uuidv4 } from "uuid";
import { convertSvgToPng } from "./imageUtils";

export const uploadAvatar = async ({ userId, avatar: data }: { userId: number; avatar: string }) => {
  const processedData = await convertSvgToPng(data);

  // Check if avatar already exists to preserve the objectKey
  const existing = await prisma.avatar.findUnique({
    where: {
      teamId_userId_isBanner: {
        teamId: 0,
        userId,
        isBanner: false,
      },
    },
    select: { objectKey: true },
  });

  const objectKey = existing?.objectKey ?? uuidv4();

  await prisma.avatar.upsert({
    where: {
      teamId_userId_isBanner: {
        teamId: 0,
        userId,
        isBanner: false,
      },
    },
    create: {
      userId: userId,
      data: processedData,
      objectKey,
      isBanner: false,
    },
    update: {
      data: processedData,
      // Don't update objectKey - keep existing to preserve URLs
    },
  });

  return `/api/avatar/${objectKey}.png`;
};

/**
 * Stores a personal user's brand logo for their booking page banner. Uses the same Avatar
 * table as the profile picture, distinguished by `isBanner`, so a user can have both.
 */
export const uploadUserBrandLogo = async ({
  userId,
  logo: data,
}: {
  userId: number;
  logo: string;
}): Promise<string> => {
  const processedData = await convertSvgToPng(data);
  const objectKey = uuidv4();

  await prisma.avatar.upsert({
    where: {
      teamId_userId_isBanner: {
        teamId: 0,
        userId,
        isBanner: true,
      },
    },
    create: {
      userId,
      data: processedData,
      objectKey,
      isBanner: true,
    },
    // A new objectKey on every upload is what busts the CDN/browser cache for the old logo.
    update: {
      data: processedData,
      objectKey,
    },
  });

  return `/api/avatar/${objectKey}.png`;
};

export const uploadLogo = async ({
  teamId,
  logo: data,
  isBanner = false,
}: {
  teamId: number;
  logo: string;
  isBanner?: boolean;
}): Promise<string> => {
  const objectKey = uuidv4();
  const processedData = await convertSvgToPng(data);

  await prisma.avatar.upsert({
    where: {
      teamId_userId_isBanner: {
        teamId,
        userId: 0,
        isBanner,
      },
    },
    create: {
      teamId,
      data: processedData,
      objectKey,
      isBanner,
    },
    update: {
      data: processedData,
      objectKey,
    },
  });

  return `/api/avatar/${objectKey}.png`;
};
