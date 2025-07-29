import libphonenumber from 'google-libphonenumber';
import { z } from 'zod';
import { ORDER_STATUS, PLAN_STATUS, ROLE } from "../constants/db.constant.js";


const simplePassRegex = /^[A-Za-z0-9!@#$%^&*_+=.,?-]{4,16}$/;

// const complexPassRegex = /^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{4,16}$/;
const complexPassRegex = /^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)[A-Za-z0-9!@#$%^&*_+=.,?-]{8,64}$/;

const phoneValidationSchema = z.string()
    .regex(/^\+(?:[0-9]●?){6,14}[0-9]$/, 'Invalid phone number format.')
    .refine((value) => {
        try {
            const phoneUtil = libphonenumber.PhoneNumberUtil.getInstance();
            const phoneNumber = phoneUtil.parse(value);
            return phoneUtil.isValidNumber(phoneNumber);
        } catch (error) {
            return null;
        }
    }, 'Invalid phone number.');

const objectIdValidationSchema = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid ObjectId format.');

const roleSchema = z.string()
    .transform(val => val.toUpperCase())
    .refine(val => Object.values(ROLE).includes(val), {
        message: "Invalid role provided"
    });

export const userLoginSchema = z
    .object({
        whatsapp: phoneValidationSchema,
        role: roleSchema.optional(),
        password: z
            .string()
            .min(4)
            .max(16)
            .regex(simplePassRegex),
    })

export const adminLoginSchema = z
    .object({
        username: z.string().min(3).max(30),
        role: roleSchema,
        password: z
            .string()
            .min(4)
            .max(16)
            .regex(complexPassRegex),
    })

export const vendorSchema = z
    .object({
        name: z.string().trim().min(3).max(100),
        shopName: z.string().trim().min(2).max(30),
        primaryPhone: phoneValidationSchema,
        whatsapp: phoneValidationSchema,
        email: z.string().email().optional(),
        address: z.string().trim().min(5).max(200),
        role: roleSchema.optional(),
        language: z.string(z.enum(['en', 'fr'])).optional(),
        password: z.string()
            .min(4)
            .max(16)
            .regex(simplePassRegex),
        agreeToTerms: z.literal(true, {
            errorMap: () => ({ message: "You must agree to the terms and conditions" })
        })
    })

export const vendorUpdateSchema = z
    .object({
        name: z.string().trim().min(3).max(100),
        shopName: z.string().trim().min(2).max(30),
        primaryPhone: phoneValidationSchema,
        whatsapp: phoneValidationSchema,
        email: z.string().email(),
        address: z.string().trim().min(5).max(200),
        language: z.string(z.enum(['en', 'fr'])),
        password: z.string()
            .min(4)
            .max(16)
            .regex(simplePassRegex),
        newPassword: z.string()
            .min(4)
            .max(16)
            .regex(simplePassRegex),
    })
    .partial()

export const agentSchema = z
    .object({
        name: z.string().trim().min(3).max(100),
        shopName: z.string().trim().min(2).max(30),
        email: z.string().email().optional(),
        region: z.array(z.string().min(3)),
        agreeToTerms: z.literal(true, {
            errorMap: () => ({ message: "You must agree to the terms and conditions" })
        }),
        primaryPhone: phoneValidationSchema,
        whatsapp: phoneValidationSchema,
        address: z.string().trim().min(5).max(200),
        language: z.string(z.enum(['en', 'fr'])).optional(),
        role: roleSchema,
        bio: z.string().min(10).max(500).optional(),
        logo: z.array(z.string().url()).optional(),
        delivery_fee: z.object({
            standard: z.number().min(500),
            express: z.number().min(1).optional()
        }),
        password: z.string()
            .min(4)
            .max(16)
            .regex(simplePassRegex),
    })

export const agentUpdateSchema = z
    .object({
        name: z.string().trim().min(3).max(100),
        shopName: z.string().trim().min(2).max(30),
        email: z.string().email(),
        region: z.array(z.string().min(3)),
        primaryPhone: phoneValidationSchema,
        whatsapp: phoneValidationSchema,
        isPublic: z.boolean(),
        agent_code: z.string().min(6).max(6).toUpperCase(),
        address: z.string().trim().min(5).max(200),
        bio: z.string().min(10).max(500),
        logo: z.array(z.string().url()),
        language: z.string(z.enum(['en', 'fr'])),
        delivery_fee: z.object({
            standard: z.number().min(500),
            express: z.number().min(1000)
        }).partial(),
        password: z.string()
            .min(4)
            .max(16)
            .regex(simplePassRegex),
        newPassword: z.string()
            .min(4)
            .max(16)
            .regex(simplePassRegex),
    })
    .partial()

export const resetPassSchema = z
    .object({
        whatsapp: phoneValidationSchema,
        role: roleSchema
    });

export const agentCodeSchema = z
    .object({
        agent_code: z.string().min(6).max(6).toUpperCase(),
    });

export const userIdSchema = z
    .object({
        userId: objectIdValidationSchema,
    });


//////// PRODUCTS
//////// PRODUCTS
const faqSchema = z.object({
    question: z.string().min(3),
    answer: z.string().min(3)
}).optional();

export const addProductSchema = z
    .object({
        category: z.string().trim().min(3).max(8),
        name: z.string().trim().min(3),
        price: z.string().min(1),
        // image: z.string().url().min(1),
        // gallery: z.array(z.string().url().min(1)).max(10),
        description: z.string().min(10).max(700),
        isAvailable: z.boolean(),
        hasDeliveryFee: z.boolean(),
        deliveryMethods: z.array(z.enum(["pickup", "home_delivery"])),
        paymentOptions: z.array(z.enum(["cash_payment"])),
        country: z.string().min(2),
        region: z.array(z.string().min(3)),
        pickupAddress: z.string().trim().min(10),
        faqs: z.array(faqSchema),
        deliveryAgentId: objectIdValidationSchema
    })
    .partial({
        // image: true,
        // gallery: true,
        isAvailable: true,
        hasDeliveryFee: true,
        pickupAddress: true,
        faqs: true,
        deliveryAgentId: true
    });

export const updateProductSchema = z
    .object({
        productId: objectIdValidationSchema,
        product_code: z.string().min(1).optional(),
        name: z.string().trim().min(3).optional(),
        price: z.string().min(1).optional(),
        image: z.array(z.string().min(1)).optional(),
        gallery: z.array(z.string().min(1)).optional(),
        description: z.string().min(10).max(700).optional(),
        isAvailable: z.boolean().optional(),
        hasDeliveryFee: z.boolean().optional(),
        deliveryMethods: z.array(z.enum(["pickup", "home_delivery"])).optional(),
        paymentOptions: z.array(z.enum(["cash_payment"])).optional(),
        country: z.string().min(2).optional(),
        region: z.array(z.string().min(3)).optional(),
        pickupAddress: z.string().trim().min(10).optional(),
        faqs: z.array(faqSchema).optional(),
        deliveryAgentId: objectIdValidationSchema.optional(),
        imagesToRemove: z.array(z.string().url()).optional(),
    })

export const productIdSchema = z
    .object({
        productId: objectIdValidationSchema,
    });


//////// PLANS
//////// PLANS
export const changePlanSchema = z
    .object({
        userPlanId: objectIdValidationSchema,
        newStatus: z.string(z.enum(Object.values(PLAN_STATUS)))
    });

export const userPlanIdSchema = z
    .object({
        userPlanId: objectIdValidationSchema,
    });

//////// DELIVERY
//////// DELIVERY
export const deliverySchema = z
    .object({
        productId: objectIdValidationSchema,
        vendorId: objectIdValidationSchema,
        deliveryAgentId: objectIdValidationSchema,
        userInfo: z.object({
            name: z.string().trim().min(1, "Name is required"),
            address: z.string().trim().min(1, "Address is required"),
            phone: phoneValidationSchema.optional(),
            quantity: z.number().int().positive("Quantity must be at least 1"),
            notes: z.string().nullable().optional(),
            whatsapp: phoneValidationSchema,
            deliveryType: z.string(z.enum(['standard', 'express']).default('standard')),
            lang: z.string(z.enum(['en', 'fr'])).optional()
        }),
        whatsapp: phoneValidationSchema,
        // status: z.string(z.enum(Object.values(ORDER_STATUS)).optional())
    });




//////// PAYMENTS
//////// PAYMENTS
export const initPaymentSchema = z.object({
    // Required fields
    planId: objectIdValidationSchema,
    paymentType: z.string().min(1, "Payment type is required"),
    paymentInfo: z.object({
        amount: z.number()
            .positive("Payment amount must be positive")
            .refine(val => val > 99, "A valid payment amount is required"),
        phone: phoneValidationSchema,
        name: z.string().trim().min(1, "Name is required"),
        currency: z.string().optional(),
        reason: z.string().optional(),
        email: z.string().email("Invalid email format").optional(),
    }),
}).strict();

export const paymentStatusSchema = z.object({
    paymentId: objectIdValidationSchema.optional(),
    transaction_ref: z.string().optional(),
}).refine(
    data => data.paymentId || data.transaction_ref,
    {
        message: "Either payment Id or transaction reference must be provided",
        path: ["paymentIdentifier"]
    }
);
