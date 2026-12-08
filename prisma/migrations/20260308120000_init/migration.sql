-- CreateEnum
CREATE TYPE "BetStatus" AS ENUM ('SETTLED', 'ROLLED_BACK');

-- CreateTable
CREATE TABLE "bet_ledger" (
    "bet_id" UUID NOT NULL,
    "player_id" UUID NOT NULL,
    "currency" VARCHAR(16) NOT NULL,
    "stake" DECIMAL(36,18) NOT NULL,
    "win_amount" DECIMAL(36,18) NOT NULL,
    "points_awarded" BIGINT NOT NULL,
    "status" "BetStatus" NOT NULL,
    "settled_at" TIMESTAMPTZ(3) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "bet_ledger_pkey" PRIMARY KEY ("bet_id")
);

-- CreateTable
CREATE TABLE "player_scores" (
    "player_id" UUID NOT NULL,
    "points" BIGINT NOT NULL DEFAULT 0,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "player_scores_pkey" PRIMARY KEY ("player_id")
);

-- CreateTable
CREATE TABLE "processed_messages" (
    "message_id" VARCHAR(128) NOT NULL,
    "routing_key" VARCHAR(64) NOT NULL,
    "processed_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "processed_messages_pkey" PRIMARY KEY ("message_id")
);

-- CreateIndex
CREATE INDEX "bet_ledger_player_id_idx" ON "bet_ledger"("player_id");

-- CreateIndex
CREATE INDEX "bet_ledger_status_idx" ON "bet_ledger"("status");

-- CreateIndex
CREATE INDEX "player_scores_leaderboard_idx" ON "player_scores"("points" DESC, "player_id" ASC);
