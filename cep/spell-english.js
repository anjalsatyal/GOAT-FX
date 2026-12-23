// macOS JavaScript for Automation. Only JSON data travels over stdin/stdout.
ObjC.import('AppKit');
function run() {
    const data = $.NSFileHandle.fileHandleWithStandardInput.readDataToEndOfFile;
    const words = JSON.parse(ObjC.unwrap($.NSString.alloc.initWithDataEncoding(data, $.NSUTF8StringEncoding)));
    const checker = $.NSSpellChecker.sharedSpellChecker;
    const languages = ObjC.deepUnwrap(checker.availableLanguages);
    if (languages.indexOf('en') < 0) throw Error('English spelling is unavailable on this Mac.');
    const results = [];
    for (let i = 0; i < words.length; i++) {
        const word = words[i];
        const range = checker.checkSpellingOfStringStartingAtLanguageWrapInSpellDocumentWithTagWordCount(word, 0, 'en', false, 0, null);
        if (range.length > 0) {
            const guesses = ObjC.deepUnwrap(checker.guessesForWordRangeInStringLanguageInSpellDocumentWithTag(range, word, 'en', 0)) || [];
            results.push([word, guesses.slice(0, 6).map(g => word.slice(0,range.location) + g + word.slice(range.location + range.length))]);
        }
    }
    return JSON.stringify(results);
}
