import libphonenumber from 'google-libphonenumber';
import { z } from 'zod';
import { ROLE } from "../constants/db.constant.js";


const simplePassRegex = /^[A-Za-z0-9!@#$%^&*()_+{}|:"<>?`~\-=\[\]\\;',.\/\s]{4,16}$/;

// const complexPassRegex = /^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{4,16}$/;
const complexPassRegex = /^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[!?@#$%^&*]).{8,}$/;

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

export const adminLoginSchema = z
    .object({
        primaryPhone: phoneValidationSchema,
        username: z.string().min(3).max(30),
        email: z.string().email(),
        role: z.string().toUpperCase(),
        password: z
            .string()
            .min(4)
            .max(22)
        // .regex(complexPassRegex),
    })
    .partial({
        primaryPhone: true,
        username: true,
        email: true,
    })
    .refine(
        (data) => data.primaryPhone || data.email || data.username,
        {
            message: 'You must provide at least one of: primaryPhone, email, or username.',
        }
    )
    .superRefine((data, ctx) => {
        if (data.role !== ROLE.DELIVERY_AGENT) {
            // Use complexPassRegex for roles other than DELIVERY_AGENT
            if (!complexPassRegex.test(data.password)) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    message: 'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character.',
                    path: ['password'], // Associate the error with the 'password' field
                });
            }
        } else {
            // Use simplePassRegex for DELIVERY_AGENT
            if (!simplePassRegex.test(data.password)) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    message: 'Password must be between 4 and 16 characters.',
                    path: ['password'], // Associate the error with the 'password' field
                });
            }
        }
    });
// .refine(
//     (data) => {
//         if (data.role !== ROLE.DELIVERY_AGENT) {
//             // Use complexPassRegex for roles other than DELIVERY_AGENT
//             return complexPassRegex.test(data.password);
//         } else {
//             console.log('dimepl');
//             // Use simplePassRegex for DELIVERY_AGENT
//             return simplePassRegex.test(data.password);
//         }
//     },
//     {
//         message: data =>
//             data.role !== ROLE.DELIVERY_AGENT
//                 ? 'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character.'
//                 : 'Password must be between 4 and 22 characters.',
//     }
// );

export const userLoginSchema = z
    .object({
        primaryPhone: phoneValidationSchema,
        username: z.string().min(3).max(30),
        email: z.string().email(),
        role: z.string().toUpperCase(),
        password: z
            .string()
            .min(4)
            .max(16)
            .regex(simplePassRegex),
    }).partial({
        primaryPhone: true,
        username: true,
        email: true,
        password: true,
        role: true,
    })
    .refine(
        (data) => data.primaryPhone || data.email || data.username,
        {
            message: 'You must provide at least a primary phone, email, or username.',
        }
    );

export const userSchema = z
    .object({
        username: z.string().min(3).max(30),
        firstName: z.string().min(3).max(30),
        lastName: z.string().min(3).max(30),
        email: z.string().email(),
        primaryPhone: phoneValidationSchema,
        otherPhones: z.array(phoneValidationSchema),
        whatsapp: phoneValidationSchema,
        region: z.string().min(3).max(30),
        address: z.string().min(3).max(30),
        addressDescription: z.string().min(3).max(200),
        password: z
            .string()
            .min(4)
            .max(16)
            .regex(simplePassRegex),
        role: z.string().toUpperCase(),
        agreeToTerms: z.boolean().refine((value) => value === true, {
            message: 'You must agree to our terms and conditions to proceed.',
        })
    })
    .partial({
        username: true,
        firstName: true,
        lastName: true,
        email: true,
        otherPhones: true,
        whatsapp: true,
        password: true,
        role: true,
    });

export const userUpdateSchema = z
    .object({
        username: z.string().min(3).max(30),
        firstName: z.string().min(3).max(30),
        lastName: z.string().min(3).max(30),
        email: z.string().email(),
        primaryPhone: phoneValidationSchema,
        otherPhones: z.array(phoneValidationSchema),
        whatsapp: phoneValidationSchema,
        region: z.string().min(3).max(30),
        address: z.string().min(3).max(30),
        addressDescription: z.string().min(3).max(200),
        password: z
            .string()
            .min(4)
            .max(16)
            .regex(simplePassRegex),
        newPassword: z
            .string()
            .min(4)
            .max(16)
            .regex(simplePassRegex),
    })
    .partial({
        username: true,
        firstName: true,
        lastName: true,
        email: true,
        primaryPhone: true,
        otherPhones: true,
        whatsapp: true,
        region: true,
        address: true,
        addressDescription: true,
        password: true,
        newPassword: true
    });

export const agentSchema = z
    .object({
        firstName: z.string().min(3).max(30),
        lastName: z.string().min(3).max(30),
        nickName: z.string().min(3).max(20),
        username: z.string().min(3).max(30),
        email: z.string().email(),
        region: z.string(),
        agreeToTerms: z.boolean().refine((value) => value === true, {
            message: 'You must agree to our terms and conditions to proceed.',
        }),
        avatar: z.string(),
        bio: z.string().min(3).max(200),
        primaryPhone: phoneValidationSchema,
        paymentNumber: phoneValidationSchema,
        otherPhones: z.array(phoneValidationSchema),
        whatsapp: phoneValidationSchema,
        role: z.string().toUpperCase(),
        password: z
            .string()
            .min(4)
            .max(16)
            .regex(simplePassRegex),
        address: z.string(),
        cardId: z.string(),
        delivery_fee: z.object({
            standard: z.number(),
            express: z.number(),
        })
    })
    .partial({
        username: true,
        email: true,
        nickName: true,
        avatar: true,
        bio: true,
        paymentNumber: true,
        otherPhones: true,
        whatsapp: true,
    });

export const agentUpdateSchema = z
    .object({
        firstName: z.string().min(3).max(30),
        lastName: z.string().min(3).max(30),
        nickName: z.string().min(3).max(20),
        username: z.string().min(3).max(30),
        email: z.string().email(),
        region: z.string(),
        avatar: z.string(),
        bio: z.string().min(3).max(200),
        primaryPhone: phoneValidationSchema,
        paymentNumber: phoneValidationSchema,
        otherPhones: z.array(phoneValidationSchema),
        whatsapp: phoneValidationSchema,
        password: z
            .string()
            .min(4)
            .max(16)
            .regex(simplePassRegex),
        newPassword: z
            .string()
            .min(4)
            .max(16)
            .regex(simplePassRegex),
        address: z.string(),
        cardId: z.string(),
        delivery_fee: z.object({
            standard: z.number(),
            express: z.number(),
        })
    })
    .partial({
        firstName: true,
        lastname: true,
        nickName: true,
        username: true,
        email: true,
        region: true,
        avatar: true,
        bio: true,
        primaryPhone: true,
        paymentNumber: true,
        otherPhones: true,
        whatsapp: true,
        paymentNumber: true,
        otherPhones: true,
        whatsapp: true,
        password: true,
        newPassword: true,
        address: true,
        cardId: true,
        delivery_fee: true
    });

export const agenceAdminSchema = z
    .object({
        firstName: z.string().min(3).max(30),
        lastName: z.string().min(3).max(30),
        username: z.string().min(3).max(30),
        email: z.string().email(),
        storeId: objectIdValidationSchema,
        storeCode: z.string(),
        primaryPhone: phoneValidationSchema,
        paymentNumber: phoneValidationSchema,
        otherPhones: z.array(phoneValidationSchema),
        whatsapp: phoneValidationSchema,
        region: z.string(),
        agreeToTerms: z.boolean().refine((value) => value === true, {
            message: 'You must agree to our terms and conditions to proceed.',
        }),
        role: z.string().toUpperCase(),
        password: z
            .string()
            .min(4)
            .max(22)
            .regex(complexPassRegex),
        address: z.string(),
        bio: z.string().min(3).max(200),
        cardId: z.string(),
    })
    .partial({
        username: true,
        email: true,
        paymentNumber: true,
        otherPhones: true,
        whatsapp: true,
        bio: true
    });

export const agenceAdminUpdateSchema = z
    .object({
        firstName: z.string().min(3).max(30),
        lastName: z.string().min(3).max(30),
        username: z.string().min(3).max(30),
        email: z.string().email(),
        primaryPhone: phoneValidationSchema,
        paymentNumber: phoneValidationSchema,
        otherPhones: z.array(phoneValidationSchema),
        whatsapp: phoneValidationSchema,
        region: z.string(),
        password: z
            .string()
            .min(4)
            .max(22)
            .regex(complexPassRegex),
        newPassword: z
            .string()
            .min(4)
            .max(22)
            .regex(complexPassRegex),
        address: z.string(),
        bio: z.string().min(3).max(200),
        cardId: z.string(),
    })
    .partial({
        firstName: true,
        lastName: true,
        username: true,
        email: true,
        primaryPhone: true,
        paymentNumber: true,
        otherPhones: true,
        whatsapp: true,
        region: true,
        password: true,
        newPassword: true,
        address: true,
        bio: true,
        cardId: true
    });

export const agenceStoreSchema = z
    .object({
        name: z.string().max(30, "Name must be at most 30 characters long").min(3, "Name must be at least 3 characters long"),
        storeCode: z.string().max(10, "Store-Code must be at most 10 characters long").min(5, "Store-Code must be at least 5 characters long"),
        description: z.string(),
        logo: z.string().url("Logo must be a valid URL"),
        banner: z.string().url("Banner must be a valid URL"),
        address: z.string(),
        location: z.object({
            longitude: z.number(),
            latitude: z.number(),
        }),
        contactNumber: z.array(phoneValidationSchema),
        website: z.string().url("Website must be a valid URL"),
        facebook: z.string().url("Facebook must be a valid URL"),
        openingHours: z.array(
            z.object({
                day: z.string(),
                open: z.string().regex(/^(0[0-9]|1[0-2]):[0-5][0-9](AM|PM)$/i, "Open time must be in HH:MM AM/PM format"),
                close: z.string().regex(/^(0[0-9]|1[0-2]):[0-5][0-9](AM|PM)$/i, "Close time must be in HH:MM AM/PM format"),
            })
        ),
        servicesOffered: z.array(z.string()),
        serviceFee: z.number().int().min(1),
        paymentMethods: z.array(z.string()),
        bottles: z.array(z.object({
            number: z.number(), // the number of the bottle in stock
            bottle: z.string(), // the id of the bottle
        })),
    })
    .partial({
        description: true,
        logo: true,
        banner: true,
        location: true,
        website: true,
        facebook: true,
        services_offered: true
    });

export const adminSchema = z
    .object({
        firstName: z.string().min(3).max(30),
        lastName: z.string().min(3).max(30),
        username: z.string().min(3).max(30),
        email: z.string().email(),
        primaryPhone: phoneValidationSchema,
        otherPhones: z.array(phoneValidationSchema),
        whatsapp: phoneValidationSchema,
        region: z.string(),
        agreeToTerms: z.boolean().refine((value) => value === true, {
            message: 'You must agree to our terms and conditions to proceed.',
        }),
        role: z.string().toUpperCase(),
        password: z
            .string()
            .min(8, 'Atleast 8 characters')
            .max(22, 'Maximum is 22 characters')
            .regex(complexPassRegex, 'Invalid password. Must contain - an uppercase, a lowercase letter, a number and atleast one of the following symbols: !,?,@,#,$,%,^,&,*'),
        address: z.string(),
        bio: z.string().min(3).max(200),
        cardId: z.string(),
    })
    .partial({
        otherPhones: true,
        whatsapp: true,
        bio: true
    });

export const adminUpdateSchema = z
    .object({
        firstName: z.string().min(3).max(30),
        lastName: z.string().min(3).max(30),
        username: z.string().min(3).max(30),
        email: z.string().email(),
        primaryPhone: phoneValidationSchema,
        otherPhones: z.array(phoneValidationSchema),
        whatsapp: phoneValidationSchema,
        region: z.string(),
        password: z
            .string()
            .min(4)
            .max(22)
            .regex(complexPassRegex),
        newPassword: z
            .string()
            .min(4)
            .max(22)
            .regex(complexPassRegex),
        address: z.string(),
        bio: z.string().min(3).max(200),
        cardId: z.string(),
    })
    .partial({
        firstName: true,
        lastName: true,
        username: true,
        email: true,
        primaryPhone: true,
        otherPhones: true,
        whatsapp: true,
        region: true,
        password: true,
        newPassword: true,
        address: true,
        bio: true,
        cardId: true
    });

export const userIdSchema = z
    .object({
        userId: objectIdValidationSchema,
    });

export const newBottleSchema = z
    .object({
        type: z.string(),
        brand: z.string(),
        size: z.number(),
        sizeUnit: z.object({
            symbol: z.string(),
            label: z.string(),
        }),
        price: z.number(),
        currency: z.object({
            code: z.string(),
            label: z.string(),
            symbol: z.string(),
        }),
        images: z.array(z.string()),
    })
    .partial({
        type: true,
        sizeUnit: true,
        currency: true,
        images: true,
    });

export const updateBottleSchema = z
    .object({
        bottleId: objectIdValidationSchema,
        type: z.string(),
        brand: z.string(),
        size: z.number(),
        sizeUnit: z.object({
            symbol: z.string(),
            label: z.string(),
        }),
        price: z.number(),
        currency: z.object({
            code: z.string(),
            label: z.string(),
            symbol: z.string(),
        }),
        images: z.array(z.string()),
        imagesToReplace: z.array(
            z.object({
                index: z.number(),
                url: z.string(),
            })
        )
    })
    .partial({
        type: true,
        brand: true,
        size: true,
        price: true,
        sizeUnit: true,
        currency: true,
        images: true,
        imagesToReplace: true,
    });

export const bottleIdSchema = z
    .object({
        bottleId: objectIdValidationSchema,
    });

export const bottleIdsSchema = z
    .object({
        bottleIds: z.array(objectIdValidationSchema),
    });

export const newStoreSchema = z
    .object({
        name: z.string().min(1, { message: "Name is required" }), // Required
        storeCode: z.string().min(1, { message: "Store code is required" }), // Required
        description: z.string().optional(), // Optional
        logo: z.array(z.string()).optional(), // Optional
        banner: z.array(z.string()).optional(), // Optional
        address: z.string().min(1, { message: "Address is required" }), // Required
        location: z.object({
            longitude: z.number(),
            latitude: z.number(),
        }).optional(), // Optional
        contactNumber: z.array(phoneValidationSchema).optional(), // Optional
        website: z.string().optional(), // Optional
        facebook: z.string().optional(), // Optional
        openingHours: z.array(
            z.object({
                day: z.string(),
                open: z.string(),
                close: z.string(),
            })
        ).optional(), // Optional
        servicesOffered: z.array(z.string()).optional(), // Optional
        serviceFee: z.number().int().min(1),
        paymentMethods: z.array(z.string()).optional(), // Optional
        owner: z.string().optional(), // Optional (assuming it's an ObjectId as a string)
    })
    .transform((data) => {
        // Remove fields with `undefined` values
        const cleanedData = Object.fromEntries(
            Object.entries(data).filter(([_, value]) => value !== undefined)
        );
        return cleanedData;
    });

export const storeOwnerSchema = z
    .object({
        firstName: z.string().min(3).max(30),
        lastName: z.string().min(3).max(30),
        email: z.string().email(),
        primaryPhone: phoneValidationSchema,
        paymentNumber: phoneValidationSchema,
        otherPhones: z.array(phoneValidationSchema),
        whatsapp: phoneValidationSchema,
        region: z.string(),
        agreeToTerms: z.boolean().refine((value) => value === true, {
            message: 'You must agree to our terms and conditions to proceed.',
        }),
        role: z.string().toUpperCase(),
        password: z
            .string()
            .min(4)
            .max(22)
            .regex(complexPassRegex),
        address: z.string(),
        bio: z.string().min(3).max(200),
        cardId: z.string(),
    })
    .partial({
        email: true,
        paymentNumber: true,
        otherPhones: true,
        whatsapp: true,
        bio: true
    });

export const updateStoreSchema = z
    .object({
        storeId: objectIdValidationSchema,
        name: z.string(),
        storeCode: z.string(),
        description: z.string(),
        logo: z.array(z.string()),
        banner: z.array(z.string()),
        address: z.string(),
        location: z.object({
            longitude: z.number(),
            latitude: z.number(),
        }),
        contactNumber: z.array(phoneValidationSchema),
        website: z.string(),
        facebook: z.string(),
        openingHours: z.array(
            z.object({
                day: z.string(),
                open: z.string(),
                close: z.string(),
            })
        ),
        servicesOffered: z.array(z.string()),
        serviceFee: z.number().int().min(1),
        paymentMethods: z.array(z.string()),
        // imagesToReplace: z.array(
        //     z.object({
        //         index: z.number(),
        //         url: z.string(),
        //     })
        // ),
        replaceBanner: z.boolean(),
        replaceLogo: z.boolean(),
    })
    .partial()
    .merge(z.object({ storeId: objectIdValidationSchema }))
    .transform((data) => {
        // Remove fields with `undefined` and null values
        const cleanedData = Object.fromEntries(
            Object.entries(data).filter(([_, value]) => !!value)
        );
        return cleanedData;
    });

export const storeIdSchema = z
    .object({
        storeId: objectIdValidationSchema,
    }).partial();


export const storeSingleBottleSchema = z
    .object({
        bottleId: objectIdValidationSchema,
        quantity: z.number().int().min(0),
    });

export const storeBottlesSchema = z
    .object({
        bottles: z.array(z.object({
            bottle: objectIdValidationSchema,
            number: z.number().int().min(0),
        })),
    });

export const newOrderSchema = z
    .object({
        userId: objectIdValidationSchema,
        storeId: objectIdValidationSchema,
        agentId: objectIdValidationSchema,
        orderItems: z.array(z.object({
            gasBottleId: objectIdValidationSchema,
            quantity: z.number()
        })),
        paymentInfo: z.object({
            paymentMethod: z.string().toUpperCase(),
        }),
        feeType: z.string(),
        // totalAmount: z.number().int().min(1),
        deliveryAddress: z.string(),
    })
    .partial({
        userId: true,
        agentId: true,
    });

export const updateOrderSchema = z
    .object({
        orderId: objectIdValidationSchema,
        storeId: objectIdValidationSchema,
        agentId: objectIdValidationSchema,
        orderItems: z.array(z.object({
            gasBottleId: objectIdValidationSchema,
            quantity: z.number(),
        })),
        paymentInfo: z.object({
            paymentMethod: z.string().toUpperCase(),
        }),
        feeType: z.string(),
        totalAmount: z.number(),
        deliveryAddress: z.string(),
        deliveryChargeFee: z.number().int().min(1),
        deliveryPercentFee: z.number().int().min(1),
    })
    .partial({
        storeId: true,
        agentId: true,
        orderItems: true,
        paymentInfo: true,
        totalAmount: true,
        deliveryAddress: true,
        deliveryChargeFee: true,
        deliveryPercentFee: true,
    });

export const orderIdSchema = z
    .object({
        orderId: objectIdValidationSchema,
    });

export const changeOrderStatusSchema = z
    .object({
        orderId: objectIdValidationSchema,
        newStatus: z.string(),
        userOrderCode: z.number(),
        storeOrderCode: z.number(),
        agentId: objectIdValidationSchema,
    })
    .partial({
        userOrderCode: true,
        storeOrderCode: true,
        agentId: true,
    });

export const requestSchema = z
    .object({
        // requesterId: objectIdValidationSchema,
        // requesterRole: z.string(),
        requestType: z.string(),
        amount: z.number(),
        reason: z.string().min(3).max(250),
        orderId: objectIdValidationSchema
    })
    .partial({
        orderId: true,
        // requesterId: true,
        // requesterRole: true
    });

export const changeRequestStatusSchema = z
    .object({
        requestId: objectIdValidationSchema,
        newStatus: z.string().toUpperCase(),
        password: z
            .string()
            .min(8, 'Atleast 8 characters')
            .max(22, 'Maximum is 22 characters')
            .regex(complexPassRegex, 'Invalid password. Must contain - an uppercase, a lowercase letter, a number and atleast one of the following symbols: !,?,@,#,$,%,^,&,*'),
    });

export const initPaymentSchema = z.object({
    // Required fields
    orderId: objectIdValidationSchema,
    paymentType: z.string().min(1, "Payment type is required"),
    paymentInfo: z.object({
        amount: z.number()
            .positive("Payment amount must be positive")
            .refine(val => val > 99, "A valid payment amount is required"),
        phone: phoneValidationSchema,
        name: z.string().min(1, "Name is required"),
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

export const initCashPaymentSchema = z.object({
    orderId: objectIdValidationSchema,
    amountCollected: z.number(),
})


export const newTicketSchema = z
    .object({
        agencyId: objectIdValidationSchema,
        subject: z.string().min(3).max(50),
        description: z.string().min(50).max(360),
        status: z.string(),
        priority: z.string(),
        assignedTo: z.string(),
        assignedRole: z.string(),
    })
    .partial({
        status: true,
        priority: true,
        assignedTo: true,
        assignedRole: true,
    });

export const updateTicketSchema = z
    .object({
        ticketId: objectIdValidationSchema,
        subject: z.string().min(3).max(50),
        description: z.string().min(50).max(360),
        status: z.string(),
        priority: z.string(),
        assignedTo: z.string(),
        assignedRole: z.string(),
        updateNotes: z.string(),
    })
    .partial({
        subject: true,
        description: true,
        status: true,
        priority: true,
        assignedTo: true,
        assignedRole: true,
        updateNotes: true,
    });

export const resetPassSchema = z
    .object({
        primaryPhone: phoneValidationSchema,
        role: z.string().toUpperCase()
    });


export const userSocialLoginSchema = z.object({
    phone: z
        .string()
        .regex(/^\+(?:[0-9]●?){6,14}[0-9]$/)
        .refine((value) => {
            try {
                const phoneUtil = libphonenumber.PhoneNumberUtil.getInstance();
                const phoneNumber = phoneUtil.parse(value);
                return phoneUtil.isValidNumber(phoneNumber);
            } catch (error) {
                return null;
            }
        }),
    agreeToTerms: z.boolean().refine((value) => value === true, {
        message: 'You must agree to our terms and conditions to proceed.',
    }),
});