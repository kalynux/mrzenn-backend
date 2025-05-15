import xss from 'xss';

export class Sanitizer {
    constructor() {}

    objSani(data) {
        Object.keys(data).forEach((key) => {
            if (!data[key]) return delete data[key];
            if (typeof data[key] === 'string') {
                data[key] = this.XSani(data[key]);
                return;
            }
            if (typeof data[key] === 'object') {
                data[key] = this.objSani(data[key]);
                return;
            }
            if (typeof data[key] === 'array') {
                const newArray = [];
                data[key].forEach((keyItem) => {
                    if (typeof keyItem === 'string') {
                        newArray.push(this.XSani(keyItem));
                        return;
                    }
                    if (typeof keyItem === 'object') {
                        newArray.push(this.objSani(keyItem));
                        return;
                    }
                });
                data[key] = newArray;
                return;
            }
        });
        return data;
    }

    XSani(data) {
        if (!data) return 'undefined';
        return xss(data);
    }
}
