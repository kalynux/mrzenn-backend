import dotenv from "dotenv"
import successCode from "../constants/success.constant.js";
import errorHandler from "../managers/error.manager.js";
import { XSani } from "../middlewares/sanitisers.midware.js";
import Utility from "../utils/util.js";
dotenv.config()

const utils = new Utility()

 function getRes(message = "how are you?") {
    const result = { res: message?.status || "OK", message: message?.message || message, ...(message?.code ? { code: message.code } : {}) };
    return result
}

 function getError(from = "unknown", ref = "unknown", error) {
    !!error && errorHandler.logErrorsToFile(error)
    const result = errorHandler.getErrorByRef(from, ref)
    return result
}

 function setErrorReason(reason, response) {
    const result = { ...response, message: { message: response.message, reason } }
    return result
}

 function setCustomRes(fields, response, customField) {
    const result = { message: { ...response, [customField || "warning"]: fields } }
    return result
}


 function objSani(data) {
    Object.keys(data).forEach(key => {
        if (!data[key]) return delete data[key]
        if (typeof data[key] === 'string') {
            data[key] = XSani(data[key])
            return
        }
        if (typeof data[key] === 'object') {
            data[key] = objSani(data[key])
            return
        }
        if (typeof data[key] === 'array') {
            const newArray = []
            data[key].forEach(keyItem => {
                if (typeof keyItem === 'string') {
                    newArray.push(XSani(keyItem))
                    return
                }
                if (typeof keyItem === 'object') {
                    newArray.push(objSani(keyItem))
                    return
                }
            })
            data[key] = newArray
            return
        }

    })
    return data
}

 function removeEmptyInput(data) {
    Object.keys(data).forEach(key => {
        if (!data[key]) return delete data[key]
    })
    return data
}


 function processAnalysis({ searches, filters }) {
    const preferredFilter = processPreferredFilter(filters)
    const preferredSearch = processPreferredSearch(searches)

    return { preferredSearch, preferredFilter }
}

 function processPreferredFilter(filters) {
    if (utils.isEmpty(filters)) return ({})

    // process filter results
    const filterOptions = { conditions: {} }

    filters.forEach((filter) => {
        const filterObj = JSON.parse(filter)

        if (filterObj.item.conditions) {
            const conditions = filterObj.item.conditions

            Object.keys(conditions).forEach((field) => {
                const value = JSON.stringify(conditions[field])

                if (!(field in filterOptions.conditions)) {
                    filterOptions.conditions[field] = {}
                }

                if (value in filterOptions.conditions[field]) {
                    filterOptions.conditions[field][value]++
                } else {
                    filterOptions.conditions[field][value] = 1
                }
            })
        } else {
            const filterItem = filterObj.item
            Object.keys(filterItem).forEach((field) => {
                const value = JSON.stringify(filterItem[field])

                if (!(field in filterOptions)) {
                    filterOptions[field] = {}
                }

                if (value in filterOptions[field]) {
                    filterOptions[field][value]++
                } else {
                    filterOptions[field][value] = 1
                }
            })
        }

    })

    let mostRepeatedOptions = { conditions: {} }

    for (const fields in filterOptions) {
        if (fields === "conditions" && !!filterOptions.conditions) {
            const filterConditions = filterOptions.conditions
            Object.keys(filterConditions).forEach((field) => {
                let mostRepeatedOption = { option: '', count: 0 }
                const options = filterConditions[field]

                Object.keys(options).forEach((option) => {
                    if (options[option] > mostRepeatedOption.count) {
                        mostRepeatedOption = { option, count: options[option] }
                    }
                })

                mostRepeatedOptions.conditions[field] = mostRepeatedOption
            })
            delete filterOptions.conditions
        } else {
            Object.keys(filterOptions).forEach((field) => {
                let mostRepeatedOption = { option: '', count: 0 }
                const options = filterOptions[field]

                Object.keys(options).forEach((option) => {
                    if (options[option] > mostRepeatedOption.count) {
                        mostRepeatedOption = { option, count: options[option] }
                    }
                })

                mostRepeatedOptions[field] = mostRepeatedOption
            })
        }
    }

    // restructuring the filter
    const preferredFilter = { conditions: {} }
    for (const fields in mostRepeatedOptions) {
        if (fields === "conditions" && !!mostRepeatedOptions.conditions) {
            const mostRepeatedContitions = mostRepeatedOptions.conditions
            Object.keys(mostRepeatedContitions).forEach((option) => {
                const filterOptions = JSON.parse(mostRepeatedContitions[option]?.option)
                preferredFilter.conditions[option] = filterOptions
            })
            delete mostRepeatedOptions.conditions
        } else {
            Object.keys(mostRepeatedOptions).forEach((option) => {
                const filterOptions = JSON.parse(mostRepeatedOptions[option]?.option)
                preferredFilter[option] = filterOptions
            })
        }
    }

    // make sure conditino object has a value
    if (utils.isEmpty(preferredFilter.conditions)) {
        delete preferredFilter.conditions
    }

    return preferredFilter
}

 function processPreferredSearch(searches) {
    if (utils.isEmpty(searches)) return ""

    // process search results
    const searchCounts = {}
    searches.forEach((item) => {
        const search = JSON.parse(item)
        if (search.item in searchCounts) {
            searchCounts[search.item]++
        } else {
            searchCounts[search.item] = 1
        }
    })

    const preferredSearch = Object.keys(searchCounts).reduce((acc, search) => searchCounts[acc] > searchCounts[search] ? acc : search)
    return preferredSearch
}