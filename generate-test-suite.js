#!/usr/bin/env node

/**
 * Machine Tags Plugin Test Suite Generator
 * 
 * This script generates a comprehensive set of test documents
 * to validate machine tag functionality across different use cases.
 */

const fs = require('fs');
const path = require('path');

// Test data for generating various machine tag patterns
const testData = {
    namespaces: {
        'geo': {
            description: 'Geographic data',
            predicates: {
                'lat': ['49.2827', '51.5074', '40.7128', '-33.8688'],
                'lon': ['-123.1207', '-0.1278', '-74.0060', '151.2093'],
                'city': ['"Vancouver"', '"London"', '"New York"', '"Sydney"'],
                'country': ['Canada', 'UK', 'USA', 'Australia'],
                'elevation': ['54m', '11m', '10m', '58m']
            }
        },
        'event': {
            description: 'Event information',
            predicates: {
                'type': ['conference', 'workshop', 'meetup', 'seminar', 'presentation'],
                'date': ['2025-08-05', '2025-09-15', '2024-12-01', '2025-01-20'],
                'location': ['"Vancouver Convention Centre"', '"Royal Festival Hall"', '"Madison Square Garden"'],
                'organizer': ['"Tech Corp"', '"Academic Society"', '"Community Group"'],
                'capacity': ['500', '100', '2000', '50']
            }
        },
        'music': {
            description: 'Music metadata',
            predicates: {
                'artist': ['"The Beatles"', '"Miles Davis"', '"Radiohead"', '"Bach"'],
                'album': ['"Abbey Road"', '"Kind of Blue"', '"OK Computer"', '"Brandenburg Concertos"'],
                'genre': ['rock', 'jazz', 'classical', 'electronic'],
                'year': ['1969', '1959', '1997', '1721'],
                'duration': ['47:23', '45:56', '53:21', '78:15']
            }
        },
        'dc': {
            description: 'Dublin Core metadata',
            predicates: {
                'title': ['"My Research Paper"', '"Technical Documentation"', '"Project Notes"'],
                'creator': ['"Jane Smith"', '"John Doe"', '"Research Team"'],
                'subject': ['technology', 'science', 'philosophy', 'art'],
                'date': ['2025-08-05', '2024-11-20', '2025-01-15'],
                'language': ['en', 'fr', 'de', 'es']
            }
        },
        'person': {
            description: 'Person identification',
            predicates: {
                'name': ['"Alice Johnson"', '"Bob Wilson"', '"Carol Davis"'],
                'role': ['speaker', 'organizer', 'participant', 'moderator'],
                'organization': ['"Tech Corp"', '"University"', '"Startup Inc"'],
                'email': ['alice@example.com', 'bob@company.org', 'carol@university.edu']
            }
        },
        'project': {
            description: 'Project management',
            predicates: {
                'name': ['"Website Redesign"', '"Research Study"', '"Product Launch"'],
                'status': ['active', 'completed', 'planned', 'cancelled'],
                'priority': ['high', 'medium', 'low'],
                'deadline': ['2025-09-30', '2025-12-15', '2026-03-01'],
                'team': ['"Development"', '"Research"', '"Marketing"']
            }
        }
    },

    // Invalid test cases for validation testing
    invalidTags: [
        '123:invalid=test',           // namespace starts with number
        'geo:123invalid=test',        // predicate starts with number
        'incomplete',                 // missing predicate and value
        'geo:lat',                   // missing value
        'geo:=123',                  // missing predicate
        ':lat=123',                  // missing namespace
        'geo lat=123',               // space instead of colon
        'geo:lat 123',              // space instead of equals
    ],

    // Complex scenarios for advanced testing
    complexScenarios: [
        {
            title: 'Conference Event with Multiple Metadata',
            tags: [
                'event:type=conference',
                'event:date=2025-08-05',
                'event:location="Vancouver Convention Centre"',
                'geo:city="Vancouver"',
                'geo:country=Canada',
                'dc:title="Tech Conference 2025"',
                'person:organizer="Jane Smith"'
            ]
        },
        {
            title: 'Music Collection with Detailed Metadata',
            tags: [
                'music:artist="The Beatles"',
                'music:album="Abbey Road"',
                'music:year=1969',
                'music:genre=rock',
                'dc:creator="Beatles"',
                'geo:country=UK'
            ]
        },
        {
            title: 'Research Project Documentation',
            tags: [
                'project:name="AI Research"',
                'project:status=active',
                'project:priority=high',
                'dc:subject=technology',
                'dc:creator="Research Team"',
                'person:lead="Dr. Wilson"'
            ]
        }
    ]
};

// Test file templates
const templates = {
    basic: (tags, title, content) => `# ${title}

${content}

## Machine Tags
${tags.map(tag => `- ${tag}`).join('\n')}

## Inline Tags
This document contains ${tags.join(' ')} for testing purposes.

## Code Block
\`\`\`machine-tags
${tags.join('\n')}
\`\`\`
`,

    narrative: (tags, title, content) => `# ${title}

${content}

The event was held at ${tags.find(t => t.includes('location')) || 'an undisclosed location'}.

${tags.filter(t => t.includes('person:')).map(tag => {
    const value = tag.split('=')[1].replace(/"/g, '');
    return `${value} was involved in organizing this event.`;
}).join(' ')}

Additional metadata: ${tags.join(' ')}
`,

    mixed: (tags, title, content) => `# ${title}

${content}

## Valid Tags
${tags.slice(0, Math.ceil(tags.length / 2)).join(' ')}

## More Content
Some regular content here with embedded tags like ${tags[Math.floor(Math.random() * tags.length)]}.

\`\`\`machine-tags
${tags.slice(Math.ceil(tags.length / 2)).join('\n')}
\`\`\`

Final paragraph with ${tags.slice(-2).join(' ')} tags.
`
};

class TestSuiteGenerator {
    constructor(outputDir) {
        this.outputDir = outputDir;
        this.testFiles = [];
        this.testReport = {
            totalFiles: 0,
            totalTags: 0,
            validTags: 0,
            invalidTags: 0,
            namespaces: new Set(),
            predicates: new Set(),
            testCases: []
        };
    }

    generateRandomTags(count = 3) {
        const tags = [];
        const namespaceKeys = Object.keys(testData.namespaces);
        
        for (let i = 0; i < count; i++) {
            const namespace = namespaceKeys[Math.floor(Math.random() * namespaceKeys.length)];
            const predicates = Object.keys(testData.namespaces[namespace].predicates);
            const predicate = predicates[Math.floor(Math.random() * predicates.length)];
            const values = testData.namespaces[namespace].predicates[predicate];
            const value = values[Math.floor(Math.random() * values.length)];
            
            tags.push(`${namespace}:${predicate}=${value}`);
            this.testReport.namespaces.add(namespace);
            this.testReport.predicates.add(`${namespace}:${predicate}`);
        }
        
        return tags;
    }

    generateBasicTestFiles() {
        console.log('Generating basic test files...');
        
        // Test each namespace individually
        Object.entries(testData.namespaces).forEach(([namespace, data]) => {
            const tags = [];
            Object.entries(data.predicates).forEach(([predicate, values]) => {
                values.forEach(value => {
                    tags.push(`${namespace}:${predicate}=${value}`);
                });
            });

            const content = templates.basic(
                tags,
                `${namespace.toUpperCase()} Namespace Test`,
                `This file tests all predicates and values for the ${namespace} namespace. It includes ${tags.length} machine tags covering various use cases for ${data.description.toLowerCase()}.`
            );

            this.writeTestFile(`${namespace}_namespace_test.md`, content, tags);
        });
    }

    generateComplexScenarioFiles() {
        console.log('Generating complex scenario files...');
        
        testData.complexScenarios.forEach((scenario, index) => {
            const content = templates.narrative(
                scenario.tags,
                scenario.title,
                `This is a complex test scenario that combines multiple namespaces and predicates to represent real-world usage patterns.`
            );

            this.writeTestFile(`scenario_${index + 1}_${scenario.title.toLowerCase().replace(/\s+/g, '_')}.md`, content, scenario.tags);
        });
    }

    generateValidationTestFiles() {
        console.log('Generating validation test files...');
        
        // Valid tags test
        const validTags = this.generateRandomTags(10);
        const validContent = templates.mixed(
            validTags,
            'Valid Machine Tags Test',
            'This file contains only valid machine tags for testing the validation functionality.'
        );
        this.writeTestFile('validation_valid_tags.md', validContent, validTags);

        // Invalid tags test
        const invalidContent = `# Invalid Machine Tags Test

This file contains invalid machine tags for testing validation error handling.

## Invalid Examples
${testData.invalidTags.map(tag => `- ${tag} (invalid)`).join('\n')}

## Mixed with Valid
Here are some ${validTags[0]} valid tags mixed with ${testData.invalidTags[0]} invalid ones.

\`\`\`machine-tags
${validTags[0]}
${testData.invalidTags[1]}
${validTags[1]}
${testData.invalidTags[2]}
\`\`\`
`;
        this.writeTestFile('validation_invalid_tags.md', invalidContent, [...validTags.slice(0, 2), ...testData.invalidTags.slice(0, 3)]);
    }

    generateSearchTestFiles() {
        console.log('Generating search test files...');
        
        // Create files for specific search patterns
        const searchTests = [
            {
                filename: 'search_terry_pratchett.md',
                tags: ['dc:creator="Terry Pratchett"', 'dc:title="Discworld Novel"', 'dc:subject=fantasy'],
                title: 'Terry Pratchett Work'
            },
            {
                filename: 'search_conferences.md',
                tags: ['event:type=conference', 'event:date=2025-08-05', 'geo:city="Vancouver"'],
                title: 'Conference Event'
            },
            {
                filename: 'search_beatles_music.md',
                tags: ['music:artist="The Beatles"', 'music:album="Abbey Road"', 'music:year=1969'],
                title: 'Beatles Music'
            },
            {
                filename: 'search_geographic.md',
                tags: ['geo:lat=49.2827', 'geo:lon=-123.1207', 'geo:city="Vancouver"', 'geo:country=Canada'],
                title: 'Geographic Location'
            }
        ];

        searchTests.forEach(test => {
            const content = templates.basic(
                test.tags,
                test.title,
                `This file is specifically designed to test search patterns like *:creator="Terry Pratchett", event:type=conference, music:*="The Beatles", and geo:* queries.`
            );
            this.writeTestFile(test.filename, content, test.tags);
        });
    }

    generatePerformanceTestFiles() {
        console.log('Generating performance test files...');
        
        // Large file with many tags
        const largeTags = [];
        for (let i = 0; i < 50; i++) {
            largeTags.push(...this.generateRandomTags(5));
        }
        
        const largeContent = `# Performance Test - Large File

This file contains ${largeTags.length} machine tags to test performance with large documents.

${largeTags.map((tag, index) => `Tag ${index + 1}: ${tag}`).join('\n\n')}

\`\`\`machine-tags
${largeTags.join('\n')}
\`\`\`
`;
        this.writeTestFile('performance_large_file.md', largeContent, largeTags);

        // Multiple smaller files for vault-wide testing
        for (let i = 0; i < 10; i++) {
            const tags = this.generateRandomTags(3);
            const content = templates.basic(
                tags,
                `Performance Test File ${i + 1}`,
                `This is performance test file ${i + 1} with a few machine tags for vault-wide search testing.`
            );
            this.writeTestFile(`performance_small_${i + 1}.md`, content, tags);
        }
    }

    generateEdgeCaseFiles() {
        console.log('Generating edge case test files...');
        
        const edgeCases = [
            {
                filename: 'edge_case_quotes.md',
                tags: ['dc:title="Title with \\"quotes\\""', 'dc:description="Multi word value"', 'event:location="Place, with commas"'],
                title: 'Quoted Values Test'
            },
            {
                filename: 'edge_case_special_chars.md',
                tags: ['project:url=https://example.com/path?param=value', 'dc:identifier=ISBN:978-0123456789', 'geo:coordinates=49.2827,-123.1207'],
                title: 'Special Characters Test'
            },
            {
                filename: 'edge_case_unicode.md',
                tags: ['dc:title="Café élégant"', 'geo:city="São Paulo"', 'person:name="José García"'],
                title: 'Unicode Characters Test'
            }
        ];

        edgeCases.forEach(test => {
            const content = templates.mixed(
                test.tags,
                test.title,
                `This file tests edge cases with special characters, quotes, and unicode in machine tag values.`
            );
            this.writeTestFile(test.filename, content, test.tags);
        });
    }

    writeTestFile(filename, content, tags) {
        const filePath = path.join(this.outputDir, filename);
        fs.writeFileSync(filePath, content);
        
        this.testFiles.push(filename);
        this.testReport.totalFiles++;
        this.testReport.totalTags += tags.length;
        
        // Count valid vs invalid tags
        tags.forEach(tag => {
            if (testData.invalidTags.includes(tag)) {
                this.testReport.invalidTags++;
            } else {
                this.testReport.validTags++;
            }
        });

        this.testReport.testCases.push({
            filename,
            tagCount: tags.length,
            tags: tags.slice(0, 5), // First 5 tags for report
            hasInvalidTags: tags.some(tag => testData.invalidTags.includes(tag))
        });

        console.log(`  ✓ Generated ${filename} (${tags.length} tags)`);
    }

    generateTestReport() {
        const report = `# Machine Tags Plugin Test Suite Report

Generated on: ${new Date().toISOString()}

## Summary
- **Total Files**: ${this.testReport.totalFiles}
- **Total Tags**: ${this.testReport.totalTags}
- **Valid Tags**: ${this.testReport.validTags}
- **Invalid Tags**: ${this.testReport.invalidTags}
- **Unique Namespaces**: ${this.testReport.namespaces.size}
- **Unique Predicates**: ${this.testReport.predicates.size}

## Test Categories

### 1. Basic Namespace Tests
Tests each namespace individually with all predicates and values.

### 2. Complex Scenarios
Real-world scenarios combining multiple namespaces.

### 3. Validation Tests
Files with valid and invalid tags for testing validation functionality.

### 4. Search Tests
Files designed to test specific search patterns:
- \`*:creator="Terry Pratchett"\`
- \`event:type=conference\`
- \`music:*="The Beatles"\`
- \`geo:*\`

### 5. Performance Tests
Large files and multiple small files for testing performance.

### 6. Edge Cases
Special characters, quotes, and unicode in tag values.

## Test Files Generated

${this.testReport.testCases.map(test => `### ${test.filename}
- **Tags**: ${test.tagCount}
- **Sample Tags**: ${test.tags.slice(0, 3).join(', ')}
- **Has Invalid Tags**: ${test.hasInvalidTags ? 'Yes (warning)' : 'No (pass)'}
`).join('\n')}

## How to Use This Test Suite

### 1. Manual Testing
1. Open each test file in Obsidian
2. Use "Validate machine tags" command
3. Use "List machine tags" command
4. Verify expected behavior

### 2. Search Testing
1. Enable vault indexing in settings
2. Run "Rebuild machine tag index" command
3. Use "Search vault by machine tags" with these patterns:
   - \`event:type=conference\`
   - \`*:creator="Terry Pratchett"\`
   - \`music:*="The Beatles"\`
   - \`geo:\`
   - \`dc:subject=*\`

### 3. Performance Testing
1. Open \`performance_large_file.md\`
2. Test validation speed
3. Monitor memory usage during indexing
4. Test search response times

### 4. Validation Testing
1. Open \`validation_invalid_tags.md\`
2. Run validation command
3. Verify invalid tags are properly identified
4. Check error messages are helpful

## Expected Results

### Validation Command
- Valid files should show "All X machine tags are valid"
- Invalid files should show "Found X invalid machine tags"

### Search Command
- \`event:type=conference\` should find conference-related files
- \`*:creator="Terry Pratchett"\` should find Terry Pratchett files
- \`music:*="The Beatles"\` should find Beatles music files
- \`geo:\` should find all files with geographic tags

### List Command
- Should organize tags by namespace
- Should show predicate=value format
- Should handle quoted values correctly

## Cleanup
To remove test files: delete all \`*.md\` files in the test directory.
`;

        fs.writeFileSync(path.join(this.outputDir, 'TEST_SUITE_REPORT.md'), report);
        console.log(`\n✓ Generated test suite report: TEST_SUITE_REPORT.md`);
    }

    generate() {
        console.log(`\nGenerating Machine Tags Test Suite in: ${this.outputDir}\n`);
        
        // Create output directory
        if (!fs.existsSync(this.outputDir)) {
            fs.mkdirSync(this.outputDir, { recursive: true });
        }

        // Generate all test categories
        this.generateBasicTestFiles();
        this.generateComplexScenarioFiles();
        this.generateValidationTestFiles();
        this.generateSearchTestFiles();
        this.generatePerformanceTestFiles();
        this.generateEdgeCaseFiles();

        // Generate comprehensive test report
        this.generateTestReport();

        console.log(`\n🎉 Test suite generation complete!`);
        console.log(`📁 Generated ${this.testFiles.length} test files`);
        console.log(`🏷️  Created ${this.testReport.totalTags} machine tags`);
        console.log(`📋 See TEST_SUITE_REPORT.md for detailed information\n`);
        
        return this.testReport;
    }
}

// Main execution
if (require.main === module) {
    const outputDir = process.argv[2] || './machine-tags-test-suite';
    const generator = new TestSuiteGenerator(outputDir);
    generator.generate();
}

module.exports = TestSuiteGenerator;
