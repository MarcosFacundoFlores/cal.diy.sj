-- CreateEnum
CREATE TYPE "public"."UserPlan" AS ENUM ('FREE', 'PAID');

-- AlterTable
ALTER TABLE "public"."users" ADD COLUMN     "plan" "public"."UserPlan" NOT NULL DEFAULT 'FREE';
