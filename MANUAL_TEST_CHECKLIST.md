# Machine Tags Plugin - Manual Test Checklist

This checklist helps you systematically test all machine tag functionality.

## Setup ✅

- [ ] Plugin is installed and enabled
- [ ] Vault indexing is enabled in settings (`Settings > Machine Tags > Enable vault indexing`)
- [ ] Test files have been generated (`npm run test`)

## Basic Functionality Tests

### 1. Command Availability ✅
With a note open in edit mode, press `Cmd+P` and verify these commands appear:
- [ ] "Machine Tags: Insert machine tag"
- [ ] "Machine Tags: Validate machine tags in current note" 
- [ ] "Machine Tags: List all machine tags in current note"
- [ ] "Machine Tags: Search vault by machine tags"
- [ ] "Machine Tags: Rebuild machine tag index"

### 2. Insert Machine Tag ✅
1. [ ] Open any note in edit mode
2. [ ] Run "Insert machine tag" command
3. [ ] Fill in modal:
   - Namespace: `test`
   - Predicate: `demo`
   - Value: `hello`
4. [ ] Click "Insert"
5. [ ] Verify `test:demo=hello` appears at cursor position

### 3. Manual Tag Entry ✅
1. [ ] Type directly in a note: `geo:lat=49.2827 event:type=conference`
2. [ ] Run "Validate machine tags" command
3. [ ] Should show: "All 2 machine tags are valid"

### 4. Validation Testing ✅
1. [ ] Open `validation_invalid_tags.md` (from test suite)
2. [ ] Run "Validate machine tags" command
3. [ ] Should report invalid tags found
4. [ ] Verify error messages are helpful

## Search Functionality Tests

### 5. Index Rebuild ✅
1. [ ] Run "Rebuild machine tag index" command
2. [ ] Should see progress notices
3. [ ] Should complete without errors

### 6. Basic Search Patterns ✅
Run "Search vault by machine tags" and test these patterns:

#### Exact Match
- [ ] `event:type=conference` → Should find conference events
- [ ] `geo:city="Vancouver"` → Should find Vancouver locations
- [ ] `music:artist="The Beatles"` → Should find Beatles music

#### Wildcard Patterns  
- [ ] `event:type=*` → Should find any event type
- [ ] `music:*="The Beatles"` → Should find any Beatles music tags
- [ ] `*:creator="Terry Pratchett"` → Should find Terry Pratchett works
- [ ] `geo:*=*` → Should find all geographic tags

#### Namespace Queries
- [ ] `event:` → Should find all event-related tags
- [ ] `geo:` → Should find all geographic tags
- [ ] `music:` → Should find all music tags

### 7. Search Results Verification ✅
For each successful search:
- [ ] Results show clickable file links
- [ ] Clicking links opens the correct files
- [ ] File previews show the matching tags
- [ ] Result counts are accurate

## Advanced Feature Tests

### 8. Tag Listing ✅
1. [ ] Open a file with multiple machine tags
2. [ ] Run "List all machine tags" command
3. [ ] Verify tags are organized by namespace
4. [ ] Check all tags from the file appear
5. [ ] Verify tag format is correct

### 9. Code Block Rendering ✅
1. [ ] Create a machine-tags code block:
   ```
   ```machine-tags
   geo:lat=49.2827
   event:type=conference
   music:artist="The Beatles"
   ```
   ```
2. [ ] Switch to preview mode
3. [ ] Verify syntax highlighting works
4. [ ] Check color coding: blue namespace, green predicate, orange value

### 10. Settings Functionality ✅
Go to `Settings > Machine Tags` and test:
- [ ] Default namespace setting saves/loads
- [ ] Autocomplete toggle works
- [ ] Inline display toggle works
- [ ] Vault indexing toggle works
- [ ] Index batch size setting saves
- [ ] Add/remove registered namespaces

## Edge Case Tests

### 11. Special Characters ✅
Test these tag patterns:
- [ ] `dc:title="Title with \"quotes\""` → Quoted values
- [ ] `project:url=https://example.com/path` → URLs
- [ ] `geo:coordinates=49.2827,-123.1207` → Coordinates
- [ ] `dc:title="Café élégant"` → Unicode characters

### 12. Invalid Tag Handling ✅
Test these invalid patterns should be rejected:
- [ ] `123:invalid=test` → Namespace starts with number
- [ ] `geo:123invalid=test` → Predicate starts with number  
- [ ] `incomplete` → Missing predicate and value
- [ ] `geo:lat` → Missing value
- [ ] `geo:=123` → Missing predicate

### 13. Performance Tests ✅
1. [ ] Open `performance_large_file.md`
2. [ ] Run validation command → Should complete quickly
3. [ ] Run list command → Should handle many tags
4. [ ] Search across all test files → Should be responsive

## Integration Tests

### 14. Multi-File Operations ✅
1. [ ] Create tags in multiple files
2. [ ] Run index rebuild
3. [ ] Search for tags across files
4. [ ] Verify all matching files found

### 15. Real-World Scenarios ✅
Test the complex scenario files:
- [ ] Open `scenario_1_conference_event.md`
- [ ] Validate all tags
- [ ] List tags by namespace
- [ ] Search for component tags (`event:type=conference`, `geo:city="Vancouver"`)

### 16. Error Recovery ✅
1. [ ] Disable vault indexing
2. [ ] Try to search → Should show helpful error
3. [ ] Re-enable indexing
4. [ ] Rebuild index → Should work again

## User Experience Tests

### 17. Command Discoverability ✅
- [ ] Commands appear in palette when appropriate
- [ ] Command names are clear and descriptive
- [ ] Commands work in expected contexts (edit mode vs any mode)

### 18. Error Messages ✅
- [ ] Validation errors are clear and helpful
- [ ] Search errors provide guidance
- [ ] Settings validation works properly

### 19. Visual Feedback ✅
- [ ] Notice messages appear for operations
- [ ] Progress is shown for long operations
- [ ] Results are clearly formatted
- [ ] Color coding is consistent with theme

## Cleanup

### 20. Test File Removal ✅
After testing:
- [ ] Remove test files if desired
- [ ] Plugin continues to work with real files
- [ ] Settings are preserved

## Test Results Summary

**Date Tested**: ___________  
**Obsidian Version**: ___________  
**Plugin Version**: ___________  

**Tests Passed**: _____ / 75  
**Critical Issues Found**: _____  
**Minor Issues Found**: _____  

### Notes:
_Document any issues, unexpected behavior, or suggestions here:_

---

## Quick Reference

### Test Commands to Try:
```
# Search patterns to test
event:type=conference
*:creator="Terry Pratchett"
music:*="The Beatles"
geo:
dc:subject=*

# Tags to manually create
geo:lat=49.2827
event:type=meetup
music:artist="Miles Davis"
dc:creator="Jane Doe"
project:status=active
```

### Expected File Counts:
- Basic namespace tests: 6 files
- Complex scenarios: 3 files  
- Validation tests: 2 files
- Search tests: 4 files
- Performance tests: 11 files
- Edge cases: 3 files
- **Total**: ~29 test files
