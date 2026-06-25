

/**
 * RDF tructure:
 * - subject
 * - predicate
 * - object
 * 
 * Metadata structure:
 * - confidence (0 to 1)
 * - dateCreated  // Official value created date
 * - systemDateCreated // Date at time of creating rdf
 * - systemBatchID // a batch number for values modified at same time
 * - 
*/


import helpers from 'jsonld_helpers'






export class Datapoint {
    constructor() {

        this.rdfs = []

    }

    toString() {
        return rdfToString(this.rdfs)
    }

    get record() {

    }

    set(value, metadata) {
        this.rdfs = this.rdfs.concat(toRDF("UpdateAction", value, metadata))
    }

    getValues(record_id, propertyID) {
        return getValues(this.rdfs, record_id, propertyID)
    }

    get records() {
        return rdfToRecords(this.rdfs)
    }

    get valueAnalysis() {
        return valueAnalysis(this.rdfs)
    }

    compile() {
        return compile(this.rdfs)
    }

    // static
    static toString(rdfs) {
        return rdfToString(rdfs)
    }


}



export function toRDF(actionType, value, metadata, replacee) {

    let records = helpers.flatten(value)

    let results = []



    for (let r of records) {

        let systemBatchID = crypto.randomUUID()

        for (let k of Object.keys(r)) {

            if (k == "@id") { continue }

            let values = Array.isArray(r?.[k]) ? r?.[k] : [r?.[k]]


            for (let v of values) {
                results.push(getRdfRecord(actionType, r?.['@id'], k, v, replacee, metadata, systemBatchID))
            }
        }
    }
    return results
}



function getRdfRecord(actionType, record_id, propertyID, value, replacee, metadata, systemBatchID) {


    let rdf = {
        "@type": actionType || "UpdateAction",
        "subject": { "@id": record_id },
        "predicate": propertyID,
        "object": value?.['@id'] || value,
        "metadata": metadata
    }

    rdf.metadata.systemDateCreated = new Date()

    return rdf
}








export function getValues(rdfs, record_id, propertyID) {

    rdfs = rdfs.filter(x => x.predicate == propertyID && (x.subject?.['@id'] == record_id?.['@id'] || record_id))

    rdfs = compile(rdfs)

    rdfs = sort(rdfs)

    return rdfs

}
export function getValue(rdfs, record_id, propertyID) {

    return getValues(rdfs, record_id, propertyID)?.[0] || undefined

}





export function lt(item1, item2) {

    if (!item1) { return false }
    if (item1 && !item2) { return true }

    // Confidence
    if (ltNumber(item1?.metadata?.confidence, item2?.metadata?.confidence)) {
        return true
    }


    if (ltDate(item1?.metadata?.dateCreated, item2?.metadata?.dateCreated) == true) {
        return true
    }

    if (ltDate(item1?.metadata?.systemDateCreated, item2?.metadata?.systemDateCreated) == true) {
        return true
    }


    return false

}


export function gt(item1, item2) {


    if (!item1) { return false }
    if (item1 && !item2) { return true }

    if (gtNumber(item1?.metadata?.confidence, item2?.metadata?.confidence)) {
        return true
    }
    if (ltNumber(item1?.metadata?.confidence, item2?.metadata?.confidence)) {
        return false
    }


    if (gtDate(item1?.metadata?.dateCreated, item2?.metadata?.dateCreated) == true) {
        return true
    }
    if (ltDate(item1?.metadata?.dateCreated, item2?.metadata?.dateCreated) == true) {
        return false
    }

    if (gtDate(item1?.metadata?.systemDateCreated, item2?.metadata?.systemDateCreated) == true) {
        return true
    }
    if (gtDate(item1?.metadata?.systemDateCreated, item2?.metadata?.systemDateCreated) == true) {
        return false
    }

    return false

}



function isSameSubject(rdf1, rdf2) {
    return rdf1.subject?.['@id'] == rdf2.subject?.["@id"]
}

function isSameProperty(rdf1, rdf2) {
    return isSameSubject(rdf1, rdf2) && (rdf1.predicate == rdf2.predicate)
}

function isSameValue(rdf1, rdf2) {
    return isSameSubject(rdf1, rdf2) && isSameProperty(rdf1, rdf2) && ((rdf1.object?.['@id'] || rdf1.object) == (rdf2.object?.["@id"] || rdf2.object))
}







function sort(rdfs) {

    function sortComparisonFunction(rdf1, rdf2) {

        if (rdf1.subject?.['@id'] < rdf2.subject?.['@id']) {
            return true
        }
        if (rdf1.subject?.['@id'] > rdf2.subject?.['@id']) {
            return false
        }

        if (rdf1.predicate.startsWith('@') && !rdf2.predicate.startsWith('@')) {
            return true
        }

        if (!rdf1.predicate.startsWith('@') && rdf2.predicate.startsWith('@')) {
            return false
        }

        if (rdf1.predicate < rdf2.predicate) {
            return true
        }
        if (rdf1.predicate > rdf2.predicate) {
            return false
        }

        return gt(rdf1, rdf2)

    }


    rdfs.sort((a, b) => sortComparisonFunction(a, b) == false ? 1 : -1)

    return rdfs

}


/**
 * DeterminValuee if RDF1 replaces rdf2 in rdf list
 * @param {*} rdf1 
 * @param {*} rdf2 
 * @returns 
 */

function rdf1ReplacesRdf2(rdf1, rdf2) {

    let r = _rdf1ReplacesRdf2(rdf1, rdf2)
    return r

}
function _rdf1ReplacesRdf2(rdf1, rdf2) {



    // null
    if (!rdf1 || !rdf2) {
        return false
    }


    // Skip if not same object or property
    if (isSameProperty(rdf1, rdf2) == false) { return false }

    // Skip if same systemBatchID (part of same group of values)
    if (rdf1.metadata?.systemBatchID) {
        if (rdf1.metadata?.systemBatchID == rdf1.metadata?.systemBatchID) {
            return false
        }
    }

    // Skip if rdf2 is delete
    if (rdf2?.['@type'] == "DeleteAction") {
        return false
    }

    // Deal with delete 
    if (rdf1?.["@type"] == "DeleteAction") {

        if (isSameValue(rdf1, rdf2) && gt(rdf1, rdf2)) {
            return true
        }
        if (rdf1?.['object'] == "*" && gt(rdf1, rdf2)) {
            return true
        }
    }

    if (rdf1?.["@type"] == "UpdateAction") {

        return gt(rdf1, rdf2)
    }

    if (rdf1?.["@type"] == "ReplaceAction") {
        if ((rdf1?.replacee?.['@id'] || rdf1?.replacee) == (rdf2?.replacee?.['@id'] || rdf2?.replacee) && gt(rdf1, rdf2)) {
            return true
        }
        if (rdf1?.['replacee'] == "*" && gt(rdf1, rdf2)) {
            return true
        }
    }



    return false

}

/**
 * Compile a series of rdf, eliminValueating thes ones overridden 
 * @param {} rdfs 
 * @returns 
 */
export function compile(rdfs) {


    let i = 0

    rdfs = sort(rdfs)

    while (i < rdfs.length) {

        rdfs = rdfs.filter(x => rdf1ReplacesRdf2(rdfs?.[i], x) == false)

        i += 1
    }

    rdfs = sort(rdfs)

    //

    return rdfs

}


function analyzeValues(values, propertyID) {

    function median(arr) {

        arr = arr.filter(x => !isNaN(x))
        var sorted = arr.sort(function (a, b) {
            return a - b;
        });

        var length = sorted.length;

        if (length % 2 === 1) {
            return sorted[(length / 2) - 0.5];
        } else {
            return (sorted[length / 2] + sorted[(length / 2) - 1]) / 2;
        }
    }
    function getStandardDeviation(array, isPopulation = false) {
        if (!array || array.length < 2) return 0;

        // 1. Calculate the mean (average)
        const mean = array.reduce((sum, value) => sum + value, 0) / array.length;

        // 2. Calculate the sum of squared differences from the mean
        const sumOfSquares = array.reduce((sum, value) => sum + Math.pow(value - mean, 2), 0);

        // 3. Divide by N (population) or N - 1 (sample), then take the square root
        const divisor = array.length - (isPopulation ? 0 : 1);

        return Math.sqrt(sumOfSquares / divisor);
    }


    values = Array.isArray(values) ? values : values

    let r = {
        "@type": "Analysis",
        "propertyID": propertyID,
        "uniqueValues": [... new Set(values)],
        "numberOfValues": values.length,
        "numberOfUniqueValues": [... new Set(values)].length,
        "numberOfNullValues": (values.filter(x => x == undefined || x == null)).length
    }

    for (let v of values) {
        if (ltNumber(v, r?.minValue)) {
            r.minValue = v
        }
        if (gtNumber(v, r?.maxValue)) {
            r.maxValue = v
        }
        if (ltDate(v, r?.minValue)) {
            r.minValue = v
        }
        if (gtDate(v, r?.maxValue)) {
            r.maxValue = v
        }

        let nvalues = values.filter(x => !isNaN(x))
        if (nvalues.length > 0) {
            r.median = median(nvalues)
            r.average = nvalues.reduce((sum, val) => sum + val, 0) / nvalues.length;
            r.stddev = getStandardDeviation(nvalues)
        }
    }

    return r

}

function valueAnalysis(rdfs) {

    let record_id = [... new Set(rdfs.map(x => x?.subject?.['@id']))]
    if (record_id.length > 1) {
        return record_id.map(x => valueAnalysis(rdfs.filter(y => y?.subject?.['@id'] == x)))
    }
    record_id = record_id[0]

    let predicate = [... new Set(rdfs.map(x => x.predicate))]
    if (predicate.length > 1) {
        return predicate.map(x => valueAnalysis(rdfs.filter(y => y?.predicate == x)))
    }
    predicate = predicate[0]


    let compiledRDFS = compile(rdfs)
    let record = {

        "subject": { "@id": record_id },
        "predicate": predicate,
        "values": compiledRDFS,  // Active values
        "analysis": analyzeValues(compiledRDFS.map(x => x?.object), predicate),
        "journal": sort(rdfs)

    }

    // Get values 
    for (let v of compiledRDFS) {

        // Keep rdfs of same value
        let filteredRDFS = rdfs.filter(x => (x?.object?.["@id"] || x?.object) == (v?.objct?.['@id'] || v?.object))

        // Analyze values
        let metadataKeys = filteredRDFS.map(x => Object.keys(x?.metadata))
        metadataKeys = metadataKeys.flat()
        metadataKeys = [... new Set(metadataKeys)]


        v.analysis = v?.analysis || {}
        for (let k of metadataKeys) {
            v.analysis[k] = analyzeValues(filteredRDFS.map(x => x?.metadata?.[k]), k)

        }

    }

    return record


}




function rdfToString(rdf) {



    if (Array.isArray(rdf)) {
        let results = sort(rdf).map(x => rdfToString(x))
        results = results.map(x => ' - ' + x)
        results = results.join('\n')
        return 'RDFS:\n' + results
    }

    let s = `${rdf.subject?.["@id"]}`
    let p = `${rdf.predicate}`
    let o = `${rdf.object?.['@id'] || rdf.object}`
    let a = `${(rdf?.['@type'] || "").replace('Action', '')}`
    let c = `${rdf.metadata?.confidence || 0}`
    let d = ''
    if (rdf.metadata?.dateCreated) {
        let dateCreated = new Date(rdf.metadata?.dateCreated)
        d = dateCreated.toLocaleDateString()
    }


    let string = `${s} - ${p} - ${a}: ${o} (c: ${c}, d: ${d})`
    return string
}

function rdfToRecords(rdfs) {

    let records = new Map()

    for (let r of rdfs) {


        let record = records.get(r.subject?.['@id'])
        if (!record) {
            record = { "@id": r.subject?.['@id'] }
        }

        record[r.predicate] = Array.isArray(record[r.predicate]) ? record[r.predicate] : [record[r.predicate]]
        record[r.predicate].push(r.object)
        records.set(r?.['@id'], record)
    }

    records = [...records.values()]

    return records


}









// ************************************
// Helpers
// ************************************


function ltNumber(n1, n2) {

    n1 = Number(n1)
    n2 = Number(n2)

    if (isNaN(n1)) {
        return false
    }

    if (!isNaN(n1) && isNaN(n2)) {
        return true
    }

    return n1 < n2

}

function gtNumber(n1, n2) {

    n1 = Number(n1)
    n2 = Number(n2)

    if (isNaN(n1)) {
        return false
    }

    if (!isNaN(n1) && isNaN(n2)) {
        return true
    }

    return n1 > n2

}

function ltDate(date1, date2) {

    date1 = new Date(date1);
    date2 = new Date(date2);

    if (isNaN(date1.getTime())) {
        return false
    }
    if (!isNaN(date1.getTime()) && isNaN(date2.getTime())) {
        return true
    }


    return date1 < date2

}

function gtDate(date1, date2) {

    date1 = new Date(date1);
    date2 = new Date(date2);

    if (isNaN(date1.getTime())) {
        return false
    }
    if (!isNaN(date1.getTime()) && isNaN(date2.getTime())) {
        return true
    }

    return date1 > date2

}
