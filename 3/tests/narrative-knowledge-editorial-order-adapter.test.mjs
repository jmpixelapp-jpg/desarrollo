import test from "node:test";
import assert from "node:assert/strict";
import { buildNarrativeKnowledgeEvolutionDocumentOrders } from "../dist/index.js";

const work={version:"0.1.0",projectId:"p",documents:[{documentId:"c1",revision:2},{documentId:"c2",revision:1}]};
const editorialOrder={version:"0.1.0",projectId:"p",status:"complete",orderedDocuments:[{documentId:"c2",revision:1,documentOrder:20},{documentId:"c1",revision:2,documentOrder:10}],missingDocumentIds:[]};
test("adapts complete validated editorial order to character knowledge evolution",()=>{
 const result=buildNarrativeKnowledgeEvolutionDocumentOrders({work,editorialOrder});
 assert.deepEqual(result,[{documentId:"c2",revision:1,documentOrder:20},{documentId:"c1",revision:2,documentOrder:10}]);
 assert.ok(Object.isFrozen(result)); assert.ok(result.every(Object.isFrozen));
});
test("rejects partial order rather than silently assigning chapter positions",()=>{
 assert.throws(()=>buildNarrativeKnowledgeEvolutionDocumentOrders({work,editorialOrder:{...editorialOrder,status:"partial",orderedDocuments:editorialOrder.orderedDocuments.slice(0,1),missingDocumentIds:["c1"]}}),/orden editorial completo/u);
});
test("rejects cross-project and stale revision orders",()=>{
 assert.throws(()=>buildNarrativeKnowledgeEvolutionDocumentOrders({work,editorialOrder:{...editorialOrder,projectId:"other"}}),/otro proyecto/u);
 assert.throws(()=>buildNarrativeKnowledgeEvolutionDocumentOrders({work,editorialOrder:{...editorialOrder,orderedDocuments:[{...editorialOrder.orderedDocuments[0]},{...editorialOrder.orderedDocuments[1],revision:1}]}}),/revisión vigente/u);
});
test("rejects duplicate, missing and foreign document entries",()=>{
 assert.throws(()=>buildNarrativeKnowledgeEvolutionDocumentOrders({work,editorialOrder:{...editorialOrder,orderedDocuments:[editorialOrder.orderedDocuments[0],editorialOrder.orderedDocuments[0]]}}),/ajeno o duplicado/u);
 assert.throws(()=>buildNarrativeKnowledgeEvolutionDocumentOrders({work,editorialOrder:{...editorialOrder,orderedDocuments:[{documentId:"c1",revision:2,documentOrder:10}],missingDocumentIds:["c2"],status:"complete"}}),/orden editorial completo/u);
 assert.throws(()=>buildNarrativeKnowledgeEvolutionDocumentOrders({work,editorialOrder:{...editorialOrder,orderedDocuments:[{documentId:"c1",revision:2,documentOrder:10},{documentId:"other",revision:1,documentOrder:20}]}}),/ajeno o duplicado/u);
});