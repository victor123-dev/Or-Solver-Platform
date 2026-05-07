CREATE TABLE `users` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `openId` text NOT NULL,
  `name` text,
  `email` text,
  `loginMethod` text,
  `role` text DEFAULT 'user' NOT NULL,
  `createdAt` integer DEFAULT (unixepoch()) NOT NULL,
  `updatedAt` integer DEFAULT (unixepoch()) NOT NULL,
  `lastSignedIn` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `users_openId_unique` ON `users` (`openId`);
--> statement-breakpoint
CREATE TABLE `models` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `userId` integer NOT NULL,
  `name` text NOT NULL,
  `description` text,
  `problemType` text NOT NULL,
  `inputFormat` text DEFAULT 'json' NOT NULL,
  `modelData` text NOT NULL,
  `createdAt` integer DEFAULT (unixepoch()) NOT NULL,
  `updatedAt` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `parameter_presets` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `userId` integer NOT NULL,
  `name` text NOT NULL,
  `solver` text NOT NULL,
  `parameters` text NOT NULL,
  `createdAt` integer DEFAULT (unixepoch()) NOT NULL,
  `updatedAt` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `solve_tasks` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `userId` integer NOT NULL,
  `modelId` integer,
  `name` text NOT NULL,
  `problemType` text NOT NULL,
  `solver` text NOT NULL,
  `status` text DEFAULT 'queued' NOT NULL,
  `modelData` text NOT NULL,
  `parameters` text,
  `result` text,
  `objectiveValue` text,
  `solveTime` integer,
  `errorMessage` text,
  `createdAt` integer DEFAULT (unixepoch()) NOT NULL,
  `updatedAt` integer DEFAULT (unixepoch()) NOT NULL,
  `completedAt` integer
);
