// export class WhatsAppMessageParser {
//     constructor() {
//         this.commandDefinitions = {
//             // Product-related commands
//             product: {
//                 pattern: /^\/product\s*(?:[:=])\s*[A-Z]{2}-[A-Z]{3,}-[A-Z]\d{3}$/i,
//                 contentValidation: {
//                     optional: true,
//                     pattern: /^[A-Z]{2}-[A-Z]{3,}-[A-Z]\d{3}$/i,
//                     transformer: (content) => content?.toUpperCase(),
//                 },
//                 description: "Get product details from context or specific product",
//             },

//             // Language commands
//             language: {
//                 pattern: /^\/language(?:[:=]\s*[a-z]{2})?$/i,
//                 contentValidation: {
//                     optional: true,
//                     pattern: /^(en|fr)$/i,
//                     transformer: (content) => content?.toLowerCase(),
//                 },
//                 description: "Set or prompt for language preference",
//             },
//             lang: {
//                 pattern: /^\/lang(?:[:=]\s*[a-z]{2})?$/i,
//                 contentValidation: {
//                     optional: true,
//                     pattern: /^(en|fr)$/i,
//                     transformer: (content) => content?.toLowerCase(),
//                 },
//                 description: "Alias for language command",
//             },

//             // Shopping/Cart commands
//             interested: {
//                 pattern: /^\/interested(?:[:=]\s*.+)?$/i,
//                 contentValidation: {
//                     optional: true,
//                     pattern: /^[A-Z]{2}-[A-Z]{3,}-[A-Z]\d{3}$/i,
//                     transformer: (content) => content?.toUpperCase(),
//                 },
//                 description: "Initiate buying process for a product",
//             },
//             cart: {
//                 pattern: /^\/cart$/i,
//                 contentValidation: null,
//                 description: "View cart items and checkout link",
//             },
//             add_to_cart: {
//                 pattern: /^\/add[-_]to[-_]cart\s*(?:[:=])\s*.+$/i,
//                 contentValidation: {
//                     pattern: /^[A-Z]{2}-[A-Z]{3,}-[A-Z]\d{3}$/i,
//                     transformer: (content) => content.toUpperCase(),
//                 },
//                 description: "Add product to cart",
//             },
//             home_delivery: {
//                 pattern: /^\/home[-_]delivery(?:[:=]\s*.+)?$/i,
//                 contentValidation: {
//                     optional: true,
//                     pattern: /^[A-Z]{2}-[A-Z]{3,}-[A-Z]\d{3}$/i,
//                     transformer: (content) => content?.toUpperCase(),
//                 },
//                 description: "Place order for home delivery",
//             },
//             pickup: {
//                 pattern: /^\/pickup(?:[:=]\s*.+)?$/i,
//                 contentValidation: {
//                     optional: true,
//                     pattern: /^[A-Z]{2}-[A-Z]{3,}-[A-Z]\d{3}$/i,
//                     transformer: (content) => content?.toUpperCase(),
//                 },
//                 description: "Place order for pickup",
//             },

//             // Product information commands
//             more_options: {
//                 pattern: /^\/more[-_]options(?:[:=]\s*.+)?$/i,
//                 contentValidation: {
//                     optional: true,
//                     pattern: /^[A-Z]{2}-[A-Z]{3,}-[A-Z]\d{3}$/i,
//                     transformer: (content) => content?.toUpperCase(),
//                 },
//                 description: "View more options for a product",
//             },
//             gallery: {
//                 pattern: /^\/gallery(?:[:=]\s*.+)?$/i,
//                 contentValidation: {
//                     optional: true,
//                     pattern: /^[A-Z]{2}-[A-Z]{3,}-[A-Z]\d{3}$/i,
//                     transformer: (content) => content?.toUpperCase(),
//                 },
//                 description: "View product gallery",
//             },
//             faq: {
//                 pattern: /^\/faq(?:[:=]\s*.+)?$/i,
//                 contentValidation: {
//                     optional: true,
//                     pattern: /^[A-Z]{2}-[A-Z]{3,}-[A-Z]\d{3}$/i,
//                     transformer: (content) => content?.toUpperCase(),
//                 },
//                 description: "View product FAQs",
//             },
//             vendor_contact: {
//                 pattern: /^\/vendor[-_]contact(?:[:=]\s*.+)?$/i,
//                 contentValidation: {
//                     optional: true,
//                     pattern: /^[A-Z]{2}-[A-Z]{3,}-[A-Z]\d{3}$/i,
//                     transformer: (content) => content?.toUpperCase(),
//                 },
//                 description: "Get vendor contact information",
//             },
//             more_from_vendor: {
//                 pattern: /^\/more[-_]from[-_]vendor(?:[:=]\s*.+)?$/i,
//                 contentValidation: {
//                     optional: true,
//                     pattern: /^[A-Z]{2}-[A-Z]{3,}-[A-Z]\d{3}$/i,
//                     transformer: (content) => content?.toUpperCase(),
//                 },
//                 description: "View more products from same vendor",
//             },

//             // User information commands
//             address: {
//                 pattern: /^\/address[:=].{1,100}$/i,
//                 contentValidation: {
//                     pattern: /^[a-zA-Z0-9\s,.\-\/]{1,100}$/,
//                     transformer: (content) => content.trim(),
//                 },
//                 description: "Set delivery address",
//             },
//             name: {
//                 pattern: /^\/name[:=].{1,50}$/i,
//                 contentValidation: {
//                     pattern: /^[a-zA-Z\s]{1,50}$/,
//                     transformer: (content) => content.trim(),
//                 },
//                 description: "Set customer name",
//             },
//             tel: {
//                 pattern: /^\/tel[:=].+$/i,
//                 contentValidation: {
//                     pattern: /^\+\d{1,4}\d{6,14}$/,
//                     transformer: (content) => content.trim(),
//                 },
//                 description: "Set contact telephone number",
//             },

//             // Order tracking commands
//             get_my_order: {
//                 pattern: /^\/get[-_]my[-_]order[:=]\s*\{.*\}$/i,
//                 contentValidation: {
//                     pattern: /^\{.*\}$/,
//                     transformer: (content) => {
//                         try {
//                             return JSON.parse(content.trim());
//                         } catch (e) {
//                             throw new Error("Invalid JSON format");
//                         }
//                     },
//                 },
//                 description: "Retrieve order information",
//             },
//             check_order_status: {
//                 pattern: /^\/check[-_]order[-_]status\s*(?:[:=])\s*[a-fA-F0-9]{24}$/i,
//                 contentValidation: {
//                     pattern: /^[a-fA-F0-9]{24}$/,
//                     transformer: (content) => content.trim(),
//                 },
//                 description: "Check status of an order",
//             },

//             // Agent/Delivery commands

//             mark_as_delivered: {
//                 pattern: /^\/mark[-_]as[-_]delivered\s*(?:[:=])\s*[a-fA-F0-9]{24}$/i,
//                 contentValidation: {
//                     pattern: /^[a-fA-F0-9]{24}$/,
//                     transformer: (content) => content.trim(),
//                 },
//                 description: "Mark order as delivered",
//             },
//             agent_has_seen: {
//                 pattern: /^\/agent[-_]has[-_]seen[:=]\s*[a-fA-F0-9]{24}$/i,
//                 contentValidation: {
//                     pattern: /^[a-fA-F0-9]{24}$/,
//                     transformer: (content) => content.trim(),
//                 },
//                 description: "Agent acknowledges order",
//             },
//             agent_on_way: {
//                 pattern: /^\/agent[-_]on[-_]way[:=]\s*[a-fA-F0-9]{24}$/i,
//                 contentValidation: {
//                     pattern: /^[a-fA-F0-9]{24}$/,
//                     transformer: (content) => content.trim(),
//                 },
//                 description: "Agent is en route",
//             },

//             // Authentication commands
//             reset_password: {
//                 pattern:
//                     /^\/reset[-_]password[:=][a-zA-Z0-9_\-]+\.[a-zA-Z0-9_\-]+\.[a-zA-Z0-9_\-]+$/i,
//                 contentValidation: {
//                     pattern: /^[a-zA-Z0-9_\-]+\.[a-zA-Z0-9_\-]+\.[a-zA-Z0-9_\-]+$/,
//                     transformer: (content) => content.trim(),
//                 },
//                 description: "Reset password with JWT token",
//             },

//             // Help command
//             help: {
//                 pattern: /^\/help$/i,
//                 contentValidation: null,
//                 description: "Display help information",
//             },
//             approved_ads: {
//                 pattern: /^\/approved[-_]ads$/i,
//                 contentValidation: null,
//             },
//         };
//     }

//     parser(message) {
//         // Validate input
//         if (typeof message !== "string") {
//             return this._error("INVALID_FORMAT", "Message must be a string");
//         }

//         const msg = message.trim();

//         const trimmedMessage = msg.replace(/^[@/]+/, "/");

//         // Handle non-command messages (for AI agent)
//         if (!trimmedMessage.startsWith("/")) {
//             return this._formatResponse(null, trimmedMessage, false);
//         }

//         // Normalize the message (support both : and = separators)
//         const normalized = this._normalizeMessage(trimmedMessage);
//         console.log({ normalized })
//         const [commandName, content] = this._extractCommandAndContent(normalized);

//         // Validate command exists
//         if (!this.commandDefinitions[commandName]) {
//             return this._error(
//                 "INVALID_COMMAND",
//                 `Command '/${commandName}' not recognized`,
//             );
//         }
//         console.log({ commandName })

//         const commandDef = this.commandDefinitions[commandName];

//         // Validate pattern matches
//         if (!commandDef.pattern.test(normalized)) {
//             return this._error(
//                 "INVALID_COMMAND_FORMAT",
//                 `Invalid format for command '/${commandName}'`,
//             );
//         }

//         // Handle commands that never have content
//         if (commandDef.contentValidation === null) {
//             if (content) {
//                 return this._error(
//                     "UNEXPECTED_CONTENT",
//                     `Command '/${commandName}' does not accept parameters`,
//                 );
//             }
//             return this._formatResponse(commandName, null, true);
//         }

//         // Handle optional content
//         if (commandDef.contentValidation.optional) {
//             if (!content) {
//                 return this._formatResponse(commandName, null, true);
//             }

//             // Validate content if provided
//             if (!commandDef.contentValidation.pattern.test(content)) {
//                 return this._error(
//                     "INVALID_CONTENT",
//                     `Invalid content format for command '/${commandName}'`,
//                 );
//             }

//             try {
//                 const transformedContent = commandDef.contentValidation.transformer
//                     ? commandDef.contentValidation.transformer(content)
//                     : content;
//                 return this._formatResponse(commandName, transformedContent, true);
//             } catch (e) {
//                 return this._error("TRANSFORMATION_ERROR", e.message);
//             }
//         }

//         // Handle required content
//         if (!content) {
//             return this._error(
//                 "MISSING_CONTENT",
//                 `Command '/${commandName}' requires a parameter`,
//             );
//         }

//         if (!commandDef.contentValidation.pattern.test(content)) {
//             return this._error(
//                 "INVALID_CONTENT",
//                 `Invalid content format for command '/${commandName}'`,
//             );
//         }

//         try {
//             const transformedContent = commandDef.contentValidation.transformer
//                 ? commandDef.contentValidation.transformer(content)
//                 : content;
//             return this._formatResponse(commandName, transformedContent, true);
//         } catch (e) {
//             return this._error("TRANSFORMATION_ERROR", e.message);
//         }
//     }

//     _normalizeMessage(message) {
//         return message.trim().replace(/^(\S+)\s*([:=])\s*/, "$1$2");
//     }

//     _extractCommandAndContent(message) {
//         // Find first occurrence of : or =
//         const separatorMatch = message.match(/[:=]/);

//         if (!separatorMatch) {
//             // No separator found, entire message is the command
//             const command = message.slice(1).toLowerCase().replace(/-/g, "_");
//             return [command, ""];
//         }

//         const separatorIndex = separatorMatch.index;
//         const command = message
//             .slice(1, separatorIndex)
//             .toLowerCase()
//             .replace(/-/g, "_");
//         const content = message.slice(separatorIndex + 1).trim();

//         return [command, content];
//     }

//     _formatResponse(command, content, isCommand) {
//         return {
//             is_command: isCommand,
//             code: command,
//             content,
//             timestamp: new Date().toISOString(),
//         };
//     }

//     _error(code, message) {
//         return {
//             error: true,
//             is_command: false,
//             code,
//             message,
//             timestamp: new Date().toISOString(),
//         };
//     }

//     // Utility method to get all available commands
//     getAvailableCommands() {
//         return Object.keys(this.commandDefinitions).map((cmd) => ({
//             command: `/${cmd}`,
//             description: this.commandDefinitions[cmd].description,
//         }));
//     }
// }

export class WhatsAppMessageParser {
    // commands can have the - notation or the _ notation
    constructor() {
        this.commandDefinitions = {
            // Product-related commands
            product: {
                aliases: ["product", "produit", "producto", "produto", "montaj"],
                pattern: /^\/\S+(?:[:=]\s*.+)?$/i,
                contentValidation: {
                    optional: true,
                    pattern: /^[A-Z]{2}-[A-Z]{3,}-[A-Z]\d{3}$/i,
                    transformer: (content) => content?.toUpperCase(),
                },
                description: "Get product details from context or specific product",
            },

            // Language commands
            lang: {
                aliases: ["language", "lang", "langue", "idioma", "lougha"],
                pattern: /^\/\S+(?:[:=]\s*\S+)?$/i,
                contentValidation: {
                    optional: true,
                    pattern: /^(en|fr|es|pt|ar)$/i,
                    transformer: (content) => content?.toLowerCase(),
                },
                description: "Set or prompt for language preference",
            },
            region: {
                aliases: ["region", "regiao", "zona", "mantaqa"],
                pattern: /^\/\S+(?:[:=]\s*\S+)?$/i,
                contentValidation: {
                    optional: true,
                    pattern: /^[a-zA-Z0-9_-]{2,10}$/,
                    transformer: (content) => content?.toLowerCase(),
                },
                description: "Alias for language command",
            },

            // Shopping/Cart commands
            interested: {
                aliases: [
                    "interested",
                    "interesse",
                    "interesse_par",
                    "interesado",
                    "me_interesa",
                    "interessado",
                    "tenho_interesse",
                    "mouhtam",
                ],
                pattern: /^\/\S+(?:[:=]\s*.+)?$/i,
                contentValidation: {
                    optional: true,
                    pattern: /^[A-Z]{2}-[A-Z]{3,}-[A-Z]\d{3}$/i,
                    transformer: (content) => content?.toUpperCase(),
                },
                description: "Initiate buying process for a product",
            },
            cart: {
                aliases: ["cart", "panier", "cesta", "carrinho", "salla"],
                pattern: /^\/\S+$/i,
                contentValidation: null,
                description: "View cart items and checkout link",
            },
            add_to_cart: {
                aliases: [
                    "add_to_cart",
                    "add-to-cart",
                    "ajouter_au_panier",
                    "ajouter-panier",
                    "agregar_al_carrito",
                    "agregar-carrito",
                    "adicionar_ao_carrinho",
                    "adicionar-carrinho",
                    "zid_ila_salla",
                ],
                pattern: /^\/\S+\s*(?:[:=])\s*.+$/i,
                contentValidation: {
                    pattern: /^[A-Z]{2}-[A-Z]{3,}-[A-Z]\d{3}$/i,
                    transformer: (content) => content.toUpperCase(),
                },
                description: "Add product to cart",
            },
            home_delivery: {
                aliases: [
                    "home_delivery",
                    "home-delivery",
                    "livraison_domicile",
                    "livraison-domicile",
                    "entrega_a_domicilio",
                    "entrega-domicilio",
                    "entrega_em_casa",
                    "entrega-casa",
                    "tawssil_lil_manzil",
                ],
                pattern: /^\/\S+(?:[:=]\s*.+)?$/i,
                contentValidation: {
                    optional: true,
                    pattern: /^[A-Z]{2}-[A-Z]{3,}-[A-Z]\d{3}$/i,
                    transformer: (content) => content?.toUpperCase(),
                },
                description: "Place order for home delivery",
            },
            pickup: {
                aliases: [
                    "pickup",
                    "retrait",
                    "retrait_magasin",
                    "recoger",
                    "recogida",
                    "retirada",
                    "levantamento",
                    "istilam",
                ],
                pattern: /^\/\S+(?:[:=]\s*.+)?$/i,
                contentValidation: {
                    optional: true,
                    pattern: /^[A-Z]{2}-[A-Z]{3,}-[A-Z]\d{3}$/i,
                    transformer: (content) => content?.toUpperCase(),
                },
                description: "Place order for pickup",
            },

            // Product information commands
            more_options: {
                aliases: [
                    "more_options",
                    "more-options",
                    "plus_option",
                    "plus_options",
                    "plus-option",
                    "plus-options",
                    "mas_opciones",
                    "mas-opciones",
                    "mais_opcoes",
                    "mais-opcoes",
                    "ikhtيارات_akthar",
                ],
                pattern: /^\/\S+(?:[:=]\s*.+)?$/i,
                contentValidation: {
                    optional: true,
                    pattern: /^[A-Z]{2}-[A-Z]{3,}-[A-Z]\d{3}$/i,
                    transformer: (content) => content?.toUpperCase(),
                },
                description: "View more options for a product",
            },
            gallery: {
                aliases: [
                    "gallery",
                    "galerie",
                    "galeria",
                    "galeria_fotos",
                    "galeria-fotos",
                    "maarad",
                ],
                pattern: /^\/\S+(?:[:=]\s*.+)?$/i,
                contentValidation: {
                    optional: true,
                    pattern: /^[A-Z]{2}-[A-Z]{3,}-[A-Z]\d{3}$/i,
                    transformer: (content) => content?.toUpperCase(),
                },
                description: "View product gallery",
            },
            faq: {
                aliases: [
                    "faq",
                    "questions",
                    "questions_frequentes",
                    "questions-frequentes",
                    "preguntas",
                    "preguntas_frecuentes",
                    "perguntas",
                    "perguntas_frequentes",
                    "asila_shaia",
                ],
                pattern: /^\/\S+(?:[:=]\s*.+)?$/i,
                contentValidation: {
                    optional: true,
                    pattern: /^[A-Z]{2}-[A-Z]{3,}-[A-Z]\d{3}$/i,
                    transformer: (content) => content?.toUpperCase(),
                },
                description: "View product FAQs",
            },
            vendor_contact: {
                aliases: [
                    "vendor_contact",
                    "vendor-contact",
                    "contact_vendeur",
                    "contact-vendeur",
                    "contacto_vendedor",
                    "contato_vendedor",
                    "ittisal_baei",
                ],
                pattern: /^\/\S+(?:[:=]\s*.+)?$/i,
                contentValidation: {
                    optional: true,
                    pattern: /^[A-Z]{2}-[A-Z]{3,}-[A-Z]\d{3}$/i,
                    transformer: (content) => content?.toUpperCase(),
                },
                description: "Get vendor contact information",
            },
            more_from_vendor: {
                aliases: [
                    "more_from_vendor",
                    "more-from-vendor",
                    "plus_du_vendeur",
                    "plus-vendeur",
                    "mas_del_vendedor",
                    "mais_do_vendedor",
                    "muntajat_baei",
                ],
                pattern: /^\/\S+(?:[:=]\s*.+)?$/i,
                contentValidation: {
                    optional: true,
                    pattern: /^[A-Z]{2}-[A-Z]{3,}-[A-Z]\d{3}$/i,
                    transformer: (content) => content?.toUpperCase(),
                },
                description: "View more products from same vendor",
            },

            // User information commands
            profile: {
                aliases: ["profile", "profil", "perfil", "profilo", "malaf"],
                pattern: /^\/\S+$/i,
                contentValidation: null,
                description: "Get a link to update user profile information",
            },
            // Order tracking commands
            get_my_order: {
                aliases: [
                    "get_my_order",
                    "get-my-order",
                    "ma_commande",
                    "obtener_mi_pedido",
                    "meu_pedido",
                    "talabi",
                ],
                pattern: /^\/\S+\s*(?:[:=])\s*\{.*\}$/i,
                contentValidation: {
                    pattern: /^\{.*\}$/,
                    transformer: (content) => {
                        try {
                            return JSON.parse(content.trim());
                        } catch (e) {
                            throw new Error("Invalid JSON format");
                        }
                    },
                },
                description: "Retrieve order information",
            },
            check_order_status: {
                aliases: [
                    "check_order_status",
                    "check-order-status",
                    "statut_commande",
                    "verifier_statut_commande",
                    "estado_del_pedido",
                    "verificar_estado_pedido",
                    "status_do_pedido",
                    "verificar_status_pedido",
                    "halat_talabi",
                ],
                pattern: /^\/\S+\s*(?:[:=])\s*[a-fA-F0-9]{24}$/i,
                contentValidation: {
                    pattern: /^[a-fA-F0-9]{24}$/,
                    transformer: (content) => content.trim(),
                },
                description: "Check status of an order",
            },

            // Agent/Delivery commands

            mark_as_delivered: {
                aliases: [
                    "mark_as_delivered",
                    "mark-as-delivered",
                    "marquer_comme_livre",
                    "marcar_como_entregado",
                    "marcar_como_entregue",
                    "taslim_tamma",
                ],
                pattern: /^\/\S+\s*(?:[:=])\s*[a-fA-F0-9]{24}$/i,
                contentValidation: {
                    pattern: /^[a-fA-F0-9]{24}$/,
                    transformer: (content) => content.trim(),
                },
                description: "Mark order as delivered",
            },
            agent_has_seen: {
                aliases: [
                    "agent_has_seen",
                    "agent-has-seen",
                    "agent_a_vu",
                    "agente_ha_visto",
                    "agente_viu",
                    "alwakil_shaf",
                ],
                pattern: /^\/\S+\s*(?:[:=])\s*[a-fA-F0-9]{24}$/i,
                contentValidation: {
                    pattern: /^[a-fA-F0-9]{24}$/,
                    transformer: (content) => content.trim(),
                },
                description: "Agent acknowledges order",
            },
            agent_on_way: {
                aliases: [
                    "agent_on_way",
                    "agent-on-way",
                    "agent_en_route",
                    "agente_en_camino",
                    "agente_a_caminho",
                    "alwakil_fi_tariq",
                ],
                pattern: /^\/\S+\s*(?:[:=])\s*[a-fA-F0-9]{24}$/i,
                contentValidation: {
                    pattern: /^[a-fA-F0-9]{24}$/,
                    transformer: (content) => content.trim(),
                },
                description: "Agent is en route",
            },

            // Authentication commands
            reset_password: {
                aliases: [
                    "reset_password",
                    "reset-password",
                    "reinitialiser_mot_de_passe",
                    "restablecer_contrasena",
                    "redefinir_senha",
                    "i3adat_dabt_kalimat_sirr",
                ],
                pattern:
                    /^\/reset[-_]password[:=][a-zA-Z0-9_\-]+\.[a-zA-Z0-9_\-]+\.[a-zA-Z0-9_\-]+$/i,
                contentValidation: {
                    pattern: /^[a-zA-Z0-9_\-]+\.[a-zA-Z0-9_\-]+\.[a-zA-Z0-9_\-]+$/,
                    transformer: (content) => content.trim(),
                },
                description: "Reset password with JWT token",
            },

            // Help command
            help: {
                aliases: ["help", "aide", "ayuda", "ajuda", "mosaada"],
                pattern: /^\/\S+$/i,
                contentValidation: null,
                description: "Display help information",
            },
            approved_ads: {
                aliases: [
                    "approved_ads",
                    "approved-ads",
                    "annonces_approuvees",
                    "anuncios_aprobados",
                    "anuncios_aprovados",
                    "iilanat_mouwafaqa",
                ],
                pattern: /^\/\S+$/i,
                contentValidation: null,
            },
        };
        this.aliasIndex = {};
        for (const [canonical, def] of Object.entries(this.commandDefinitions)) {
            (def.aliases || [canonical]).forEach((alias) => {
                this.aliasIndex[alias] = canonical;
            });
        }
    }

    parse(message) {
        // Validate input
        if (typeof message !== "string") {
            return this._error("INVALID_FORMAT", "Message must be a string");
        }

        const msg = message.trim();

        const trimmedMessage = msg.replace(/^[@/]+/, "/");

        // Handle non-command messages (for AI agent)
        if (!trimmedMessage.startsWith("/")) {
            return this._formatResponse(null, trimmedMessage, false);
        }

        // Normalize the message (support both : and = separators)
        const normalized = this._normalizeMessage(trimmedMessage);
        let [commandName, content] = this._extractCommandAndContent(normalized);

        commandName = this._resolveCanonicalCommand(commandName);

        // Validate command exists
        if (!this.commandDefinitions[commandName]) {
            return this._error(
                "INVALID_COMMAND",
                `Command '/${commandName}' not recognized`,
            );
        }

        const commandDef = this.commandDefinitions[commandName];

        // Validate pattern matches
        if (!commandDef.pattern.test(normalized)) {
            return this._error(
                "INVALID_COMMAND_FORMAT",
                `Invalid format for command '/${commandName}'`,
            );
        }

        // Handle commands that never have content
        if (commandDef.contentValidation === null) {
            if (content) {
                return this._error(
                    "UNEXPECTED_CONTENT",
                    `Command '/${commandName}' does not accept parameters`,
                );
            }
            return this._formatResponse(commandName, null, true);
        }

        // Handle optional content
        if (commandDef.contentValidation.optional) {
            if (!content) {
                return this._formatResponse(commandName, null, true);
            }

            // Validate content if provided
            if (!commandDef.contentValidation.pattern.test(content)) {
                return this._error(
                    "INVALID_CONTENT",
                    `Invalid content format for command '/${commandName}'`,
                );
            }

            try {
                const transformedContent = commandDef.contentValidation.transformer
                    ? commandDef.contentValidation.transformer(content)
                    : content;
                return this._formatResponse(commandName, transformedContent, true);
            } catch (e) {
                return this._error("TRANSFORMATION_ERROR", e.message);
            }
        }

        // Handle required content
        if (!content) {
            return this._error(
                "MISSING_CONTENT",
                `Command '/${commandName}' requires a parameter`,
            );
        }

        if (!commandDef.contentValidation.pattern.test(content)) {
            return this._error(
                "INVALID_CONTENT",
                `Invalid content format for command '/${commandName}'`,
            );
        }

        try {
            const transformedContent = commandDef.contentValidation.transformer
                ? commandDef.contentValidation.transformer(content)
                : content;
            return this._formatResponse(commandName, transformedContent, true);
        } catch (e) {
            return this._error("TRANSFORMATION_ERROR", e.message);
        }
    }

    _resolveCanonicalCommand(commandName) {
        return this.aliasIndex[commandName] || commandName;
    }

    _normalizeMessage(message) {
        return message.trim().replace(/^(\S+)\s*([:=])\s*/, "$1$2");
    }

    _extractCommandAndContent(message) {
        // Find first occurrence of : or =
        const separatorMatch = message.match(/[:=]/);

        if (!separatorMatch) {
            // No separator found, entire message is the command
            const command = message.slice(1).toLowerCase().replace(/-/g, "_");
            return [command, ""];
        }

        const separatorIndex = separatorMatch.index;
        const command = message
            .slice(1, separatorIndex)
            .toLowerCase()
            .replace(/-/g, "_");
        const content = message.slice(separatorIndex + 1).trim();

        return [command, content];
    }

    _formatResponse(command, content, isCommand) {
        return {
            is_command: isCommand,
            code: command,
            content,
            timestamp: new Date().toISOString(),
        };
    }

    _error(code, message) {
        return {
            error: true,
            is_command: false,
            code,
            message,
            timestamp: new Date().toISOString(),
        };
    }

    // Utility method to get all available commands
    getAvailableCommands() {
        return Object.keys(this.commandDefinitions).map((cmd) => ({
            command: `/${cmd}`,
            description: this.commandDefinitions[cmd].description,
        }));
    }
}