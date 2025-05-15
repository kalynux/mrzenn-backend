// if the show and the hide fields are set, onth hide will be ignored
let info = {
    collection: collection.users,
    data: req.body.params,
    show: ['email', 'name'],
    hide: ['_id', 'email'],
    hideID: true,
};

// the filters should follow the mongo filter format

// when the eq is set the gt, gte, lt, lte are all ignored
// when the gt and the gte are both set, the gt is ignored
// when the lt and the lte are both set, the lt is ignored

// when the get and to is set in the row, the to is ignored

// when contains is set, the startWith and the endWith are ignored
// when startWith and endWith are set the endWith is ignored

/* -------------------------------------------*/
// //  The following is classified in term of priority. Where the left has more priority than the right
//  eq > (lte, lt, gte, gt)
//  lte > lt
//  gte > gt
//  contains > startWith > endWith

/* -------------------------------------------*/
// //  Meaning
// gt = greater than
// gte = greater than or equal to
// lt = less than
// lte = less than or equal to
// eq = equal to

// from = where the db should start getting the rows
// to = where the db should end getting the rows
// get = the next number of rows that the db should get staring from the "from"

// we assume you can guest for the contains, startWith and endWith

let filter = {
    role: 'user',
    friends: ['darwin', 'mac'],
    conditions: {
        age: {
            gt: 30,
            lt: 10,
            gte: 30,
            lte: 20,
            eq: 20,
        },
        row: { // not considered when there is not "ag" params
            from: 10,
            to: 60,
            get: 40,
            sort: {
                order: 'asc' || 'desc',
                field: 'createdAt',
            },
        },
        name: {
            contains: 'jouhn',
            startWith: 'nogo',
            endWith: 'otaka',
            caseSensitive: true,
        },
    },
    ag: []
};

// when doing aggregate query, always add "ag" props in the body.params

{
    type,
        brand,
        model,
        horsepower,
        color,
        fuelType,
        gearBox,
        category,
        condition,
        doors,
        carSeats,
        mileAge,
        year,
        price,
        features,
        priceUnit;
}

type: 'bike, residence, boat', '*';
brand: 'toyota, lexus', '*';
model: 'corolla, 4X4', '*';
horserpower: '';
color: 'black';
fuelType: 'diesel', '*';
gearBox: 'automatic', '*';
category: 'pick u^p, off-road, minivan';
condition: '1st hand';
features: '[]';
mileAge: '', '*';
year: '';
price: '', '*';
owner: '', '*';
listingFeePaid: ''; // the amount to pay before uploading your residence (credits)
feeType: '[percentage, onContact, commission]', '*';
publish: 'true';

// for percentage then we calculate a 10% of the price of the residence then ask the user to pay that amount once.

// for onContact then we take a certain amount base on the contact method, if the user try to contact the owner of the residence via whatsapp, then we remove 100credit from the listing FeePaid

// for commission, then we apply no fee since it will be uw uploading the residence with our details
