import libphonenumber from 'google-libphonenumber';
export default class Utility {
    constructor() { }

    formatFilter(filter) {
        // Initialize new filter object
        let { conditions, ag, ...rest } = filter

        if (ag && !Array.isArray(ag)) {
            throw new Error("the 'ag' object must be an array");
        }

        const newFilter = { ...(ag && { ag }), ...rest };

        // processConditions(newFilter);

        // Format the row structure of the new filter
        if (filter.conditions && filter.ag && filter.conditions.row) {
            const row = filter.conditions.row;
            const sortField = row?.sort?.field || 'createdAt';
            const sort =
                row.sort && row.sort?.order && row.sort?.order.toLowerCase() === 'asc'
                    ? { [sortField]: 1 }
                    : { [sortField]: -1 };
            const skip = row.from || 0;
            const limit = row.get ? row.get : row.to ? row.to - skip : 0;
            newFilter.row = [
                { ['$sort']: sort },
                { ['$skip']: parseInt(skip) },
                { ['$limit']: parseInt(limit) },
            ];
            newFilter.ag = [...newFilter.row];
        }

        // Format the rest of the field structure of the new filter
        if (filter.conditions) {
            for (const fieldName in filter.conditions) {
                if (fieldName === 'lookFor') {
                    newFilter['$text'] = {
                        ...newFilter['$text'],
                        ['$search']: filter.conditions[fieldName],
                    };
                }

                const field = filter.conditions[fieldName];

                if (field.eq) {
                    newFilter[fieldName] = { ...newFilter[fieldName], $eq: field.eq };
                } else {
                    if (field.gte) {
                        newFilter[fieldName] = { $gte: field.gte };
                    } else if (field.gt) {
                        newFilter[fieldName] = { $gt: field.gt };
                    }
                    if (field.lte) {
                        newFilter[fieldName] = { ...newFilter[fieldName], $lte: field.lte };
                    } else if (field.lt) {
                        newFilter[fieldName] = { ...newFilter[fieldName], $lt: field.lt };
                    }
                }

                if (field.contains) {
                    newFilter[fieldName] = {
                        ...newFilter[fieldName],
                        $regex: new RegExp(field.contains, field.caseSensitive ? undefined : 'i'),
                    };
                } else if (field.startWith) {
                    newFilter[fieldName] = {
                        ...newFilter[fieldName],
                        $regex: new RegExp(
                            `^${field.startWith}`,
                            field.caseSensitive ? undefined : 'i'
                        ),
                    };
                } else if (field.endWith) {
                    newFilter[fieldName] = {
                        ...newFilter[fieldName],
                        $regex: new RegExp(
                            `${field.endWith}$`,
                            field.caseSensitive ? undefined : 'i'
                        ),
                    };
                }

                if (field.include) {
                    newFilter[fieldName] = { ['$in']: field.include };
                }

                if (field.exclude) {
                    newFilter[fieldName] = { ['$nin']: field.exclude };
                }

                if (field.increment) {
                    newFilter['$inc'] = {
                        ...newFilter['$inc'],
                        [fieldName]: Number(field.increment),
                    };
                }

                if (field.push) {
                    newFilter['$push'] = { ...newFilter['$inc'], [fieldName]: field.push };
                }

                if (field.pushUnique) {
                    newFilter['$addToSet'] = {
                        ...newFilter['$addToSet'],
                        [fieldName]: field.pushUnique,
                    };
                }

                if (field.remove) {
                    newFilter['$pull'] = { ...newFilter['$pull'], [fieldName]: field.remove };
                }

                if (!Array.isArray(filter.conditions[fieldName] && ag)) {
                    rest = { [fieldName]: filter.conditions[fieldName], ...rest };
                }
            }
        }

        function processConditions(obj) {
            if (obj.conditions) {
                // if (typeof obj.conditions === 'string'){
                //     obj.conditions = JSON.parse(obj.conditions);
                // }
                if (obj.conditions.row) {
                    const row = obj.conditions.row;
                    const skip = row.from;
                    const limit = row.get ? row.get : row.to - skip;
                    obj.row = { skip, limit };
                }

                // Format the rest of the field structure of the new filter
                for (const fieldName in obj.conditions) {
                    if (fieldName === 'lookFor') {
                        obj['$text'] = { ...obj['$text'], ['$search']: obj.conditions[fieldName] };
                    } else {
                        const field = obj.conditions[fieldName];
                        if (field.eq) {
                            obj[fieldName] = { ...obj[fieldName], $eq: field.eq };
                        } else {
                            if (field.gte) {
                                obj[fieldName] = { $gte: field.gte };
                            } else if (field.gt) {
                                obj[fieldName] = { $gt: field.gt };
                            }
                            if (field.lte) {
                                obj[fieldName] = { ...obj[fieldName], $lte: field.lte };
                            } else if (field.lt) {
                                obj[fieldName] = { ...obj[fieldName], $lt: field.lt };
                            }
                        }

                        if (field.contains) {
                            obj[fieldName] = {
                                ...obj[fieldName],
                                $regex: new RegExp(
                                    field.contains,
                                    field.caseSensitive ? undefined : 'i'
                                ),
                            };
                        } else if (field.startWith) {
                            obj[fieldName] = {
                                ...obj[fieldName],
                                $regex: new RegExp(
                                    `^${field.startWith}`,
                                    field.caseSensitive ? undefined : 'i'
                                ),
                            };
                        } else if (field.endWith) {
                            obj[fieldName] = {
                                ...obj[fieldName],
                                $regex: new RegExp(
                                    `${field.endWith}$`,
                                    field.caseSensitive ? undefined : 'i'
                                ),
                            };
                        }

                        if (field.increment) {
                            obj['$inc'] = { ...obj['$inc'], [fieldName]: Number(field.increment) };
                        }

                        if (field.push) {
                            obj['$push'] = { ...obj['$inc'], [fieldName]: field.push };
                        }

                        if (field.pushUnique) {
                            obj['$addToSet'] = {
                                ...obj['$addToSet'],
                                [fieldName]: field.pushUnique,
                            };
                        }

                        if (field.remove) {
                            obj['$pull'] = { ...obj['$pull'], [fieldName]: field.remove };
                        }
                    }
                }

                // Remove the processed conditions
                delete obj.conditions;
            }

            // Recursively process nested objects
            for (const key in obj) {
                if (obj[key] !== null && typeof obj[key] === 'object') {
                    processConditions(obj[key]);
                }
            }
        }

        if (rest && ag) {
            const match = { ['$match']: { ...rest } };
            newFilter.ag.unshift(match);
        }

        return newFilter;
    }

    getCountryCode = (phone) => {
        const phoneNumberUtil = libphonenumber.PhoneNumberUtil.getInstance();
        try {
            const phoneNumber = phoneNumberUtil.parse(phone, 'ZZ');
            const countryCode = phoneNumber.getCountryCode();
            return countryCode;
        } catch (e) {
            return null;
        }
    };

    getRandomString(length = 10) {
        const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
        let randomString = '';
        for (let i = 0; i < length; i++) {
            randomString += characters.charAt(Math.floor(Math.random() * characters.length));
        }
        return randomString;
    }

    generateRandomString({ type = 'letter', length = 12, range }) {
        // Define character sets
        const numberSet = '0123456789';
        const letterSet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
        const symbolSet = '!@#$%^&*()_+[]{}|;:\'",.<>?';

        let characters = '';

        // Determine the range for letters and numbers
        let start = range && range.start !== undefined ? range.start : 0;
        let end;

        // Calculate the end value based on the type
        switch (type) {
            case 'number':
                end = range && range.end !== undefined ? range.end : 9; // 0-9
                break;
            case 'letter':
                end = range && range.end !== undefined ? range.end : 51; // 0-51 (52 letters)
                break;
            case 'alphaNumeric':
                end = range && range.end !== undefined ? range.end : 61; // 0-61 (52 letters + 10 numbers)
                break;
            case 'symbol':
            case 'character':
            default:
                end = range && range.end !== undefined ? range.end : (type === 'symbol' ? symbolSet.length - 1 : (letterSet + numberSet + symbolSet).length - 1);
                break;
        }

        // console.log({ start, end });

        // Build the character set based on the type
        switch (type) {
            case 'number':
                characters = numberSet.substring(start, end + 1);
                break;
            case 'letter':
                characters = letterSet.substring(start, end + 1);
                break;
            case 'symbol':
                characters = symbolSet;
                break;
            case 'alphaNumeric':
                characters = (letterSet + numberSet).substring(start, end + 1);
                break;
            case 'character':
                characters = letterSet + numberSet + symbolSet;
                break;
            default:
                throw new Error('Invalid type: Please choose one of the following - letter, number, symbol, alphaNumeric, character');
        }

        let result = '';

        // Generate the random string
        for (let i = 0; i < length; i++) {
            const randomIndex = Math.floor(Math.random() * characters.length);
            result += characters.charAt(randomIndex);
        }

        return result;
    }

    shuffleString(str) {
        let array = str.split(''); // Convert the string to an array of characters
        for (let i = array.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1)); // Generate a random index
            [array[i], array[j]] = [array[j], array[i]]; // Swap elements using destructuring assignment
        }
        return array.join(''); // Convert the array back to a string
    }

    isEmpty(data) {
        if (data === null || data === undefined) {
            return true;
        }
        if (typeof data === 'string' || Array.isArray(data)) {
            return !data.length;
        }
        if (typeof data === 'object') {
            return !Object.keys(data).length;
        }
        return false; // For other types (number, boolean, etc.)
    }

    getObjectProperty(obj, propPath) {
        const props = propPath.split('.');
        let value = obj;
        for (let i = 0; i < props.length; i++) {
            if (value && value.hasOwnProperty(props[i])) {
                value = value[props[i]];
            } else {
                return undefined;
            }
        }
        return value;
    }

    checkRequiredFields(fields, requiredFields) {
        // fields is and object
        // requiredFrields is an array of required fields
        return requiredFields.every(
            (field) => fields.hasOwnProperty(field) && fields[field].trim() !== ''
        );
    }

    stringToBoolean(str) {
        if (typeof str !== 'string') {
            return false; // or throw an error, based on your use case
        }

        const trueValues = ['true', '1', 'yes', 'y'];
        const falseValues = ['false', '0', 'no', 'n'];

        str = str.toLowerCase().trim(); // Normalize the string

        if (trueValues.includes(str)) {
            return true;
        } else if (falseValues.includes(str)) {
            return false;
        }

        // Optional: Return null or a default value if the string does not match
        return null; // or throw an error, or return false
    }
}
