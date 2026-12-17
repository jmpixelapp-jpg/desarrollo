export function summarizeMemoryBudgetLanguageCoverage({
  answerableRecords,unanswerableRecords,selectedRecords,expectedBaseLanguages,
  expectedAnswerableQueries
}){
  const sortedUnique=records=>[...new Set(records.map(record=>record.language))].sort();
  const selectedBaseLanguages=sortedUnique(selectedRecords);
  const answerableBaseLanguages=sortedUnique(answerableRecords);
  const expected=[...expectedBaseLanguages].sort();
  return {
    selectedBaseLanguages,
    answerableBaseLanguages,
    selectedLanguageCount:selectedBaseLanguages.length,
    answerableLanguageCount:answerableBaseLanguages.length,
    canonicalLanguageSet:selectedBaseLanguages.join("\\0")===expected.join("\\0"),
    answerableCoverage:answerableRecords.length===expectedAnswerableQueries
  };
}
