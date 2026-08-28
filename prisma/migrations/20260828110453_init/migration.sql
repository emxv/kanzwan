-- CreateEnum
CREATE TYPE "Currency" AS ENUM ('SAR', 'EGP', 'QAR');

-- CreateEnum
CREATE TYPE "PaymentOutcome" AS ENUM ('SUCCEEDS', 'FAILS');

-- CreateEnum
CREATE TYPE "StockStatus" AS ENUM ('IN_STOCK', 'OUT_OF_STOCK');

-- CreateEnum
CREATE TYPE "LandingSectionType" AS ENUM ('HERO', 'CATEGORIES', 'FEATURED_PRODUCTS', 'BANNERS');

-- CreateEnum
CREATE TYPE "LandingRefType" AS ENUM ('PRODUCT', 'CATEGORY', 'BANNER');

-- CreateEnum
CREATE TYPE "OrderStatus" AS ENUM ('PAID', 'FAILED');

-- CreateEnum
CREATE TYPE "CardNetwork" AS ENUM ('VISA', 'MASTERCARD', 'OTHER');

-- CreateTable
CREATE TABLE "AdminUser" (
    "id" TEXT NOT NULL DEFAULT 'singleton',
    "username" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "failedAttempts" INTEGER NOT NULL DEFAULT 0,
    "lockedUntil" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AdminUser_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AdminSettings" (
    "id" TEXT NOT NULL DEFAULT 'singleton',
    "lockoutDurationMins" INTEGER NOT NULL DEFAULT 15,
    "maxOrdersLimit" INTEGER,
    "visaFeePercent" DECIMAL(5,2) NOT NULL DEFAULT 5,
    "mastercardFeePercent" DECIMAL(5,2) NOT NULL DEFAULT 3,
    "deliveryFeeEgyptCairoSar" DECIMAL(10,2) NOT NULL DEFAULT 4,
    "deliveryFeeEgyptOtherSar" DECIMAL(10,2) NOT NULL DEFAULT 5,
    "deliveryFeeSaudiHaramainSar" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "deliveryFeeSaudiOtherSar" DECIMAL(10,2) NOT NULL DEFAULT 5,
    "deliveryFeeQatarSar" DECIMAL(10,2) NOT NULL DEFAULT 5,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AdminSettings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CurrencyRate" (
    "id" TEXT NOT NULL DEFAULT 'singleton',
    "sarToEgp" DECIMAL(12,6) NOT NULL,
    "sarToQar" DECIMAL(12,6) NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CurrencyRate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Category" (
    "id" TEXT NOT NULL,
    "nameAr" TEXT NOT NULL,
    "nameEn" TEXT NOT NULL,
    "bannerImageUrl" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Category_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Product" (
    "id" TEXT NOT NULL,
    "nameAr" TEXT NOT NULL,
    "nameEn" TEXT NOT NULL,
    "descriptionAr" TEXT NOT NULL,
    "descriptionEn" TEXT NOT NULL,
    "images" TEXT[],
    "priceBeforeSar" DECIMAL(10,2) NOT NULL,
    "priceAfterSar" DECIMAL(10,2),
    "quantity" INTEGER NOT NULL DEFAULT 0,
    "stockOverride" "StockStatus",
    "paymentOutcome" "PaymentOutcome" NOT NULL DEFAULT 'SUCCEEDS',
    "categoryId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Product_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Banner" (
    "id" TEXT NOT NULL,
    "imageUrl" TEXT NOT NULL,
    "altAr" TEXT NOT NULL,
    "altEn" TEXT NOT NULL,
    "linkUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Banner_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LandingSection" (
    "id" TEXT NOT NULL,
    "type" "LandingSectionType" NOT NULL,
    "visible" BOOLEAN NOT NULL DEFAULT true,
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LandingSection_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LandingSectionItem" (
    "id" TEXT NOT NULL,
    "landingSectionId" TEXT NOT NULL,
    "refType" "LandingRefType" NOT NULL,
    "refId" TEXT NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "LandingSectionItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Order" (
    "id" TEXT NOT NULL,
    "reference" TEXT NOT NULL,
    "status" "OrderStatus" NOT NULL,
    "currency" "Currency" NOT NULL,
    "subtotalSar" DECIMAL(10,2) NOT NULL,
    "totalInCurrency" DECIMAL(12,2) NOT NULL,
    "exchangeRate" DECIMAL(12,6),
    "cardNetwork" "CardNetwork" NOT NULL DEFAULT 'OTHER',
    "feePercent" DECIMAL(5,2) NOT NULL,
    "feeAmountSar" DECIMAL(10,2) NOT NULL,
    "deliveryFeeSar" DECIMAL(10,2) NOT NULL,
    "customerName" TEXT NOT NULL,
    "customerEmail" TEXT NOT NULL,
    "customerPhone" TEXT NOT NULL,
    "addressLine" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "country" TEXT NOT NULL,
    "failureReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Order_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OrderItem" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "productRefId" TEXT NOT NULL,
    "productId" TEXT,
    "nameAr" TEXT NOT NULL,
    "nameEn" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "unitPriceSar" DECIMAL(10,2) NOT NULL,
    "paymentOutcome" "PaymentOutcome" NOT NULL,

    CONSTRAINT "OrderItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "AdminUser_username_key" ON "AdminUser"("username");

-- CreateIndex
CREATE INDEX "LandingSectionItem_landingSectionId_idx" ON "LandingSectionItem"("landingSectionId");

-- CreateIndex
CREATE UNIQUE INDEX "Order_reference_key" ON "Order"("reference");

-- CreateIndex
CREATE INDEX "OrderItem_orderId_idx" ON "OrderItem"("orderId");

-- AddForeignKey
ALTER TABLE "Product" ADD CONSTRAINT "Product_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LandingSectionItem" ADD CONSTRAINT "LandingSectionItem_landingSectionId_fkey" FOREIGN KEY ("landingSectionId") REFERENCES "LandingSection"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderItem" ADD CONSTRAINT "OrderItem_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderItem" ADD CONSTRAINT "OrderItem_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE SET NULL ON UPDATE CASCADE;
