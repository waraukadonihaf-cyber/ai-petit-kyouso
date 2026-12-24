-- CreateTable
CREATE TABLE "PushDevice" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "endpoint" TEXT NOT NULL,
    "p256dh" TEXT NOT NULL,
    "auth" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PushDevice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NotifySetting" (
    "userId" TEXT NOT NULL,
    "caution" TEXT NOT NULL DEFAULT 'NOW',
    "direct" TEXT NOT NULL DEFAULT 'NOW',
    "consult" TEXT NOT NULL DEFAULT 'MORNING',
    "event" TEXT NOT NULL DEFAULT 'MORNING',
    "work" TEXT NOT NULL DEFAULT 'OFF',
    "quietNight" BOOLEAN NOT NULL DEFAULT true,
    "digestAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "eventsSeenAt" TIMESTAMP(3),

    CONSTRAINT "NotifySetting_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "PushKey" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "publicKey" TEXT NOT NULL,
    "privateKey" TEXT NOT NULL,

    CONSTRAINT "PushKey_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PushDevice_endpoint_key" ON "PushDevice"("endpoint");

-- CreateIndex
CREATE INDEX "PushDevice_userId_idx" ON "PushDevice"("userId");

-- AddForeignKey
ALTER TABLE "PushDevice" ADD CONSTRAINT "PushDevice_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NotifySetting" ADD CONSTRAINT "NotifySetting_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
