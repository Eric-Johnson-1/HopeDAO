CREATE TYPE "public"."campaign_status" AS ENUM('pending_review', 'active', 'milestone_review', 'completed', 'cancelled', 'expired');--> statement-breakpoint
CREATE TYPE "public"."milestone_status" AS ENUM('pending', 'in_progress', 'under_review', 'approved', 'rejected');--> statement-breakpoint
CREATE TYPE "public"."notification_type" AS ENUM('donation_received', 'milestone_approved', 'milestone_rejected', 'campaign_approved', 'campaign_flagged', 'proposal_created', 'vote_reminder', 'system');--> statement-breakpoint
CREATE TABLE "campaigns" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"on_chain_id" integer NOT NULL,
	"contract_address" varchar(42) NOT NULL,
	"creator" varchar(42) NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"category" varchar(50),
	"metadata_uri" text,
	"payment_token" varchar(42),
	"goal_amount" bigint NOT NULL,
	"total_raised" bigint DEFAULT 0 NOT NULL,
	"donor_count" integer DEFAULT 0 NOT NULL,
	"status" "campaign_status" DEFAULT 'pending_review' NOT NULL,
	"deadline" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"block_number" bigint,
	"transaction_hash" varchar(66),
	CONSTRAINT "campaigns_on_chain_id_unique" UNIQUE("on_chain_id")
);
--> statement-breakpoint
CREATE TABLE "donations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"campaign_id" uuid NOT NULL,
	"donor" varchar(42) NOT NULL,
	"amount" bigint NOT NULL,
	"token" varchar(42),
	"transaction_hash" varchar(66) NOT NULL,
	"log_index" integer,
	"block_number" bigint,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "milestones" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"campaign_id" uuid NOT NULL,
	"milestone_index" integer NOT NULL,
	"description" text,
	"target_amount" bigint NOT NULL,
	"released_amount" bigint DEFAULT 0 NOT NULL,
	"status" "milestone_status" DEFAULT 'pending' NOT NULL,
	"deadline" timestamp,
	"evidence_hash" varchar(66),
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "notifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"recipient_address" varchar(42) NOT NULL,
	"type" "notification_type" NOT NULL,
	"title" varchar(200) NOT NULL,
	"message" text,
	"reference_id" varchar(100),
	"is_read" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "proposals" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"proposal_id" varchar(78) NOT NULL,
	"proposer" varchar(42) NOT NULL,
	"title" text,
	"description" text,
	"votes_for" bigint DEFAULT 0 NOT NULL,
	"votes_against" bigint DEFAULT 0 NOT NULL,
	"votes_abstain" bigint DEFAULT 0 NOT NULL,
	"status" varchar(20) DEFAULT 'pending' NOT NULL,
	"start_block" bigint,
	"end_block" bigint,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"executed_at" timestamp,
	CONSTRAINT "proposals_proposal_id_unique" UNIQUE("proposal_id")
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"address" varchar(42) NOT NULL,
	"smart_account_address" varchar(42),
	"display_name" varchar(100),
	"avatar_url" text,
	"email" varchar(255),
	"onboarding_completed" boolean DEFAULT false NOT NULL,
	"total_donated" bigint DEFAULT 0 NOT NULL,
	"campaigns_created" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "users_address_unique" UNIQUE("address")
);
--> statement-breakpoint
CREATE TABLE "verifiers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"address" varchar(42) NOT NULL,
	"stake_amount" bigint NOT NULL,
	"reputation" integer DEFAULT 0 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"total_verified" integer DEFAULT 0 NOT NULL,
	"total_slashed" integer DEFAULT 0 NOT NULL,
	"registered_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "verifiers_address_unique" UNIQUE("address")
);
--> statement-breakpoint
ALTER TABLE "donations" ADD CONSTRAINT "donations_campaign_id_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "public"."campaigns"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "milestones" ADD CONSTRAINT "milestones_campaign_id_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "public"."campaigns"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_campaigns_status" ON "campaigns" USING btree ("status");--> statement-breakpoint
CREATE INDEX "idx_campaigns_creator" ON "campaigns" USING btree ("creator");--> statement-breakpoint
CREATE INDEX "idx_campaigns_category" ON "campaigns" USING btree ("category");--> statement-breakpoint
CREATE INDEX "idx_campaigns_on_chain_id" ON "campaigns" USING btree ("on_chain_id");--> statement-breakpoint
CREATE UNIQUE INDEX "idx_donations_tx_log" ON "donations" USING btree ("transaction_hash","log_index");--> statement-breakpoint
CREATE INDEX "idx_donations_campaign" ON "donations" USING btree ("campaign_id");--> statement-breakpoint
CREATE INDEX "idx_donations_donor" ON "donations" USING btree ("donor");--> statement-breakpoint
CREATE INDEX "idx_milestones_campaign" ON "milestones" USING btree ("campaign_id");--> statement-breakpoint
CREATE INDEX "idx_notifications_recipient" ON "notifications" USING btree ("recipient_address");--> statement-breakpoint
CREATE INDEX "idx_notifications_unread" ON "notifications" USING btree ("recipient_address","is_read");--> statement-breakpoint
CREATE INDEX "idx_proposals_status" ON "proposals" USING btree ("status");--> statement-breakpoint
CREATE INDEX "idx_proposals_proposer" ON "proposals" USING btree ("proposer");--> statement-breakpoint
CREATE INDEX "idx_users_address" ON "users" USING btree ("address");--> statement-breakpoint
CREATE INDEX "idx_users_smart_account" ON "users" USING btree ("smart_account_address");--> statement-breakpoint
CREATE INDEX "idx_verifiers_address" ON "verifiers" USING btree ("address");--> statement-breakpoint
CREATE INDEX "idx_verifiers_active" ON "verifiers" USING btree ("is_active");--> statement-breakpoint
CREATE INDEX "idx_verifiers_reputation" ON "verifiers" USING btree ("reputation");