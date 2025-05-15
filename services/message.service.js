export const textMessage = {
    languageUpdatedSuccess: {
        dfault: 'Your messaging language has been successfully updated.{{product}}',
        en: 'Your messaging language has been successfully updated.{{product}}',
        fr: 'Votre langue de messagerie a été mise à jour avec succès.{{product}}'
    },
    clickTheProductBtn: {
        en: '_Click the button below for_: {{product}}',
        fr: '_Cliquez sur le bouton ci-dessous pour_: {{product}}'
    },
    productFound: {
        en: 'Product found',
        fr: 'Produit trouvé',
    },
    getProductBtn: {
        en: 'Get Product',
        fr: 'Obtenir le produit',
    },
    moreOptionBtn: {
        en: 'ℹ️ More Options',
        fr: 'ℹ️ Plus d\'options',
    },
    interestedBtn: {
        en: '🛒 I\'m Interested',
        fr: '🛒 Je suis intéressé',
    },
    contactVendorBtn: {
        en: 'Contact Vendor',
        fr: 'Contacter le fournisseur',
    },
    mobile_payment: {
        en: 'Mobile Payment (OM, MOMO)',
        fr: 'Paiement mobile (OM, MOMO)'
    },
    cash_payment: {
        en: 'Cash Payment (On Delivery)',
        fr: 'Paiement en espèces (A la livraison)'
    },
    home_delivery: {
        en: 'Home Delivery',
        fr: 'Livraison à domicile'
    },
    pickup: {
        en: 'Pick it up in-store.',
        fr: 'Retirez-le au magasin.'
    },
    footer_delivery: {
        en: `🚚 Delivery: {{delivery_methods}}`,
        fr: `🚚 Livraison: {{delivery_methods}}`
    },
    footer_payment: {
        en: `💳 Payment: {{payment_methods}}`,
        fr: `💳 Paiement: {{payment_methods}}`
    },
    footer_vendor: {
        en: `_Sold by *{{product.vendorId.name}}*_`,
        fr: `_Vendu par *{{product.vendorId.name}}*_`
    },
    optionsList: {
        en: 'Options list',
        fr: 'Liste d\'options',
    },
    productOptions: {
        en: 'Product options',
        fr: 'Options de produit',
    },
    chooseHowToGet: {
        en: 'Choose how to receive *{{product.name}}*',
        fr: 'Choisissez comment recevoir *{{product.name}}*'
    },
    pickupProductAtAddress: {
        en: 'You can get the *{{product.name}}* at `{{product.pickupAddress}}`',
        fr: 'Vous pouvez recuperer *{{product.name}}* à `{{product.pickupAddress}}`'
    },
    contactInfoForPickup: {
        en: 'Contact *{{product.vendorId.name}}* for more info',
        fr: 'Contacter *{{product.vendorId.name}}* for more info'
    },
    deliveryFormMessage: {
        en: 'Complete the form for *{{product.name}}* delivery. Our agent will contact you after submission.',
        fr: 'Remplissez le formulaire pour la livraison de *{{product.name}}*. Notre agent vous contactera après soumission.'
    },
    deliveryFormButton: {
        en: 'Submit for Delivery',
        fr: 'Soumettre pour livraison'
    },
    productBodyMessage: {
        en: `*{{product.name}}*\n\n` +
            "💰 _Price_: `{{product.price}} FCFA`\n" +
            "🚚 _Delivery Fee_: `{{product.delivery_fee}}`\n" +
            `📍 _Location_: *{{product.region}}, {{product.country}}*\n` +
            `🆔 _Code_: *{{product.product_code}}*\n\n` +
            `_Description_:\n` +
            `{{product.description}}\n\n` +
            `🚚 Delivery: {{product.delivery_methods}}\n` +
            `💳 Payment: {{product.payment_methods}}\n`,
        fr: `*{{product.name}}*\n\n` +
            "💰 _Prix_: `{{product.price}} FCFA`\n" +
            "🚚 _Frais de livraison_: `{{product.delivery_fee}}`\n" +
            `📍 _Emplacement_: *{{product.region}}, {{product.country}}*\n` +
            `🆔 _Code_: *{{product.product_code}}*\n\n` +
            `_Description_:\n` +
            `{{product.description}}\n\n` +
            `🚚 Livraison: {{product.delivery_methods}}\n` +
            `💳 Paiement: {{product.payment_methods}}\n`
    },
    moreOptionDescription: {
        en: 'Tap the button below to explore all options regarding: *{{product}}*',
        fr: 'Appuyez sur le bouton ci-dessous pour voir plus d\'options concernant: *{{product}}*'
    },
    noProductInContext: {
        en: 'No product in message context. Please specify the product using the product code (*@product:_product_code_*).',
        fr: 'Aucun produit dans le contexte du message. Veuillez spécifier le produit en utilisant le code produit (*@product:_product_code_*).'
    },
    viewGallery: {
        en: 'View the Gallery',
        fr: 'Voir la galerie',
    },
    viewGalleryDesc: {
        en: 'More images about {{product.name}}',
        fr: 'Plus d\'images sur {{product.name}}',
    },
    viewFaq: {
        en: 'View the FAQ',
        fr: 'Consulter la FAQ'
    },
    viewFaqDesc: {
        en: 'Have some though? Get answers',
        fr: 'Vous avez des questions ? Obtenez des réponses.'
    },
    supplierContact: {
        en: 'Supplier Contact',
        fr: 'Contact fournisseur'
    },
    supplierContactDesc: {
        en: 'Want to chat with {{product.vendorId.name}}?',
        fr: 'Vous voulez discuter avec {{product.vendorId.name}}?'
    },
    moreFromSupplier: {
        en: 'More from this supplier',
        fr: 'Plus de ce fournisseur'
    },
    moreFromSupplierDesc: {
        en: 'Check other product provided by {{product.vendorId.name}}',
        fr: 'Découvrez d\'autres produits proposés par {{product.vendorId.name}}'
    },
    galleryMessage: {
        en: 'Viewing *{{product.name}}* gallery. What would you like to do?',
        fr: 'Galerie de *{{product.name}}*. Que souhaitez-vous faire?',
    },
    noGalleryFound: {
        en: 'No gallery available for *{{product.name}}*',
        fr: 'Aucune galerie disponible pour *{{product.name}}*',
    },
    noFaqFound: {
        en: 'No FAQs available for *{{product.name}}*',
        fr: 'Aucune FAQ disponible pour *{{product.name}}*'
    }
}

export const errorMessage = {
    INVALID_COMMAND: {
        en: 'Invalid command. Please try again.',
        fr: 'Commande invalide. Veuillez réessayer.',
    },
    INVALID_FORMAT: {
        en: 'Invalid message format. send "@help" for more information.',
        fr: 'Format de message invalide. Envoyez "@help" pour plus d\'informations.',
    },
    PRODUCT_FETCHING: {
        en: 'An error occurred while fetching the product. Please try again later.',
        fr: 'Une erreur est survenue lors de la récupération du produit. Veuillez réessayer plus tard.',
    },
    PRODUCT_NOT_FOUND: {
        en: 'Product not found. Please check the product code and try again.',
        fr: 'Produit non trouvé. Veuillez vérifier le code du produit et réessayer.',
    },
    VENDOR_FETCHING: {
        en: 'An error occurred while fetching the supplier. Please try again later.',
        fr: 'Une erreur est survenue lors de la récupération du fournisseur. Veuillez réessayer plus tard.',
    },
    VENDOR_NOT_FOUND: {
        en: 'Supplier not found.',
        fr: 'Fournisseur non trouvé.',
    },
    MORE_PRODUCTS_FETCHING: {
        en: 'An error occurred while fetching the supplier. Please try again later.',
        fr: 'Une erreur est survenue lors de la récupération du fournisseur. Veuillez réessayer plus tard.',
    },
    MORE_PRODUCTS_NOT_FOUND: {
        en: 'Supplier not found.',
        fr: 'Fournisseur non trouvé.',
    },
    UNEXPECTED_ERROR: {
        en: 'An unexpected error occurred. Please try again later.',
        fr: 'Une erreur inattendue est survenue. Veuillez réessayer plus tard.',
    },
    INVALID_CONTENT: {
        en: 'Invalid command value. Please check the format and try again.',
        fr: 'Valeur de commande invalide. Veuillez vérifier le format et réessayer.',
    }
    // PRODUCT_FETCHING: {}
}

export const languageMessage =
{
    messaging_product: 'whatsapp',
    type: 'interactive',
    interactive: {
        type: 'button',
        body: {
            text: `●    Please select your preferred language: \n — \n●    S'il vous plaît sélectionnez votre langue préférée:`,
        },
        action: {
            buttons: [
                {
                    type: 'reply',
                    reply: {
                        id: '@lang:en',
                        title: 'English',
                    }
                },
                {
                    type: 'reply',
                    reply: {
                        id: '@lang:fr',
                        title: 'Français',
                    }
                }
            ]
        }
    }
}


export const formatMessage = (message, type = 'text') => {
    const messgeFormat = {
        text: {
            messaging_product: 'whatsapp',
            type: 'text',
            text: {
                preview_url: message.preview_url || false,
                body: message?.message || message,
            }
        },
        image: {
            messaging_product: 'whatsapp',
            type: 'image',
            image: {
                link: message.link,
                ...(message?.message && { caption: message?.message }),
            }
        },
        contacts: {
            messaging_product: 'whatsapp',
            type: 'contacts',
            contacts: message
        },
        interactive: {
            messaging_product: 'whatsapp',
            type: 'interactive',
            interactive: {
                type: message.type,
                ...(message?.header && {
                    header: message.header
                }),
                body: {
                    text: message?.message || message,
                },
                ...(message?.footer && {
                    footer: message.footer
                }),
                action: (message?.type === 'list' ? {
                    button: message?.button || 'Menu',
                    sections: message?.sections || [
                        {
                            title: 'Menu',
                            rows: [
                                {
                                    id: 'product',
                                    title: 'Product',
                                    description: 'Product description',
                                },
                                {
                                    id: 'address',
                                    title: 'Address',
                                    description: 'Address description',
                                },
                                {
                                    id: 'name',
                                    title: 'Name',
                                    description: 'Name description',
                                },
                                {
                                    id: 'tel',
                                    title: 'Tel',
                                    description: 'Tel description',
                                }
                            ]
                        }
                    ]
                } : message?.type === 'button' ? {
                    buttons: message?.buttons || [
                        {
                            type: 'reply',
                            reply: {
                                id: 'product',
                                title: 'Product',
                            }
                        },
                        {
                            type: 'reply',
                            reply: {
                                id: 'address',
                                title: 'Address',
                            }
                        },
                        {
                            type: 'reply',
                            reply: {
                                id: 'name',
                                title: 'Name',
                            }
                        },
                        {
                            type: 'reply',
                            reply: {
                                id: 'tel',
                                title: 'Tel',
                            }
                        }
                    ],
                } : message?.type === 'cta_url' && (message?.cta_url || {
                    name: 'cta_url',
                    parameters: {
                        display_text: this.user.lang === 'fr'
                            ? '📝 Formulaire de livraison'
                            : '📝 Delivery Form',
                        url: deliveryUrl.toString()
                    }
                }))
            }
        }
    }

    return messgeFormat[type];
}


