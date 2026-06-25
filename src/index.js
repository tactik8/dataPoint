
import { Datapoint } from './datapoint.js'


function test() {

    let d = new Datapoint()

    let r1 = {
        "@type": "Thing",
        "@id": "https://www.test.com/thing1",
        "name": "thing1",
        "url": "https://www.test.com/thing1"
    }

    let m1 = {
        "confidence": 0.4,
        "dateCreated": new Date("2025-03-02")
    }

    d.set(r1, m1)



    //
    for (let i = 0; i < 5; i++) {

        let r2 = {
            "@type": "Thing",
            "@id": "https://www.test.com/thing1",
            "name": "thing_1" + String(i)
        }


        let m2 = {
            "confidence": 0.5 + (i / 20)
        }
        d.set(r2, m2)
    }

    console.log('rr', d.toString())


    let compiled = d.compile()
    console.log('cc', Datapoint.toString(compiled))


    let valueAnalysis = d.valueAnalysis

    console.table(JSON.stringify(valueAnalysis, null, 4))

}


test()