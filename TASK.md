# Machine Tags Plugin - Implementation and Testing Plan

## Overview

This plugin implements Flickr-style machine tags for Obsidian, following the `namespace:predicate=value` convention as defined in the [Flickr Machine Tags specification](https://www.flickr.com/groups/51035612836@N01/discuss/72157594497877875/).

## Machine Tag Specification

### Format
- **Syntax**: `namespace:predicate=value`
- **Namespace**: Must begin with a-z, remaining characters may be a-z, 0-9, and underscores. Case-insensitive.
- **Predicate**: Must begin with a-z, remaining characters may be a-z, 0-9, and underscores. Case-insensitive.
- **Value**: May contain any characters that a "plain vanilla" tag uses.

### Examples
- `geo:lat=49.2827`
- `geo:lon=-123.1207`
- `dc:title="My Document"`
- `event:date=2025-08-05`
- `music:artist="The Beatles"`
- `obsidian:project=machine-tags`

## Implementation Features

### Core Functionality
1. **Machine Tag Parser**
   - Parse and validate machine tag syntax
   - Extract namespace, predicate, and value components
   - Support quoted values with spaces

2. **Tag Detection and Validation**
   - Find machine tags in document content
   - Validate syntax according to Flickr specification
   - Display validation results to user

3. **Interactive Tag Management**
   - Modal dialog for inserting new machine tags
   - Autocomplete suggestions for known namespaces
   - List and browse existing tags in documents

4. **Visual Rendering**
   - Syntax highlighting for machine tags in code blocks
   - Color-coded display of namespace, predicate, and value
   - Invalid tag indication

### Commands
- `Insert machine tag` - Open modal to create new machine tag
- `Validate machine tags in current note` - Check all tags for syntax validity
- `List all machine tags in current note` - Show organized view of all tags

### Settings
- Default namespace for new tags
- Autocomplete toggle
- Inline display options
- Registered namespace management

## File Structure

```
machine-tags/
├── manifest.json          # Plugin metadata
├── package.json           # Node.js dependencies and scripts
├── main.ts                # Main plugin implementation
├── styles.css             # UI styling
├── tsconfig.json          # TypeScript configuration
├── esbuild.config.mjs     # Build configuration
├── version-bump.mjs       # Version management script
├── versions.json          # Version history
├── .editorconfig          # Editor configuration
├── .eslintrc              # Linting rules
├── .eslintignore          # Linting exclusions
├── .gitignore             # Git exclusions
├── LICENSE                # MIT license
└── TASK.md               # This implementation plan
```

## Implementation Phases

### Phase 1: Core Parser and Validation
- [x] Create basic project structure
- [x] Implement machine tag regex parsing
- [x] Add validation according to Flickr spec
- [x] Create basic plugin scaffolding

### Phase 2: User Interface Components
- [x] Create machine tag insertion modal
- [x] Add command registration
- [x] Implement settings tab with namespace management
- [x] Create tag listing modal

### Phase 3: Document Integration
- [x] Add document scanning for machine tags
- [x] Implement validation command
- [x] Create list tags command
- [x] Add code block rendering for machine tags

### Phase 4: Build System and Configuration
- [x] Set up TypeScript compilation
- [x] Configure ESBuild for bundling
- [x] Add ESLint configuration
- [x] Create version management scripts

### Phase 5: Vault-Wide Search and Indexing (COMPLETED)
- [x] Add vault-wide indexing system
- [x] Implement search query parser for wildcard patterns
- [x] Create search modal with pattern examples
- [x] Add background indexing with performance optimization
- [x] Support all Flickr search patterns (*:predicate=value, namespace:*=value, etc.)

### Phase 6: Testing and Polish (TODO)
- [ ] Install dependencies
- [ ] Build plugin successfully
- [ ] Test basic functionality
- [ ] Test edge cases and error handling
- [ ] Validate against Obsidian plugin guidelines

## Testing Plan

### Unit Tests (Manual)

#### 1. Machine Tag Parsing
- **Valid tags**:
  - `geo:lat=49.2827` → namespace: "geo", predicate: "lat", value: "49.2827"
  - `dc:title="My Document"` → namespace: "dc", predicate: "title", value: "\"My Document\""
  - `EVENT:TYPE=conference` → namespace: "event", predicate: "type", value: "conference" (case insensitive)

- **Invalid tags**:
  - `123:lat=49.2827` (namespace starts with number)
  - `geo:123lat=49.2827` (predicate starts with number)
  - `geo` (missing predicate and value)
  - `geo:lat` (missing value)

#### 2. Document Scanning
- Create test document with mixed content and machine tags
- Verify all valid tags are found
- Verify invalid tags are identified
- Test performance with large documents

#### 3. User Interface
- Test machine tag insertion modal
- Verify autocomplete functionality
- Test settings persistence
- Validate tag listing modal display

#### 4. Visual Rendering
- Test code block processor with various tag formats
- Verify syntax highlighting colors
- Test invalid tag display

### Integration Tests

#### 1. Obsidian Plugin System
- [ ] Plugin loads without errors
- [ ] Commands appear in command palette
- [ ] Settings tab displays correctly
- [ ] No conflicts with other plugins

#### 2. Real-world Usage
- [ ] Create documents with various machine tag formats
- [ ] Test with different Obsidian themes
- [ ] Verify performance with large vaults
- [ ] Test markdown export compatibility

### Edge Cases

#### 1. Content Edge Cases
- Machine tags in code blocks
- Machine tags in links
- Machine tags in tables
- Unicode characters in values
- Very long values
- Special characters in values

#### 2. Parser Edge Cases
- Malformed quotes
- Nested quotes
- Escape sequences
- Empty values
- Whitespace handling
- Line breaks in values

#### 3. UI Edge Cases
- Very long namespace/predicate names
- Large numbers of tags in document
- Rapid insertion/deletion
- Settings corruption recovery

## Quality Assurance

### Code Quality
- [ ] TypeScript compilation without errors
- [ ] ESLint passes without warnings
- [ ] Follows Obsidian plugin guidelines
- [ ] Proper error handling
- [ ] Memory leak prevention

### Documentation
- [ ] README with usage examples
- [ ] Inline code documentation
- [ ] Settings descriptions
- [ ] Command descriptions

### Performance
- [ ] Fast document scanning (< 100ms for typical documents)
- [ ] Efficient memory usage
- [ ] No UI blocking during operations
- [ ] Responsive autocomplete

## Compliance with Obsidian Guidelines

### Security
- No external network requests
- No file system access outside vault
- Secure data storage
- Input sanitization

### User Experience
- Intuitive commands and UI
- Helpful error messages
- Non-intrusive operation
- Theme compatibility

### Technical Standards
- TypeScript implementation
- Proper plugin lifecycle management
- Settings management
- Command registration

## Next Steps

1. **Install Dependencies**
   ```bash
   cd /Users/sam.dwyer/Code/obsidian/development/.obsidian/plugins/machine-tags
   npm install
   ```

2. **Build Plugin**
   ```bash
   npm run build
   ```

3. **Test Basic Functionality**
   - Enable plugin in Obsidian
   - Test commands work
   - Verify settings save/load
   - Test tag parsing

4. **Iterate and Improve**
   - Address any build errors
   - Fix functionality issues
   - Add missing features
   - Optimize performance

5. **Prepare for Release**
   - Complete documentation
   - Add GitHub repository
   - Set up CI/CD pipeline
   - Submit to community plugins

## Known Limitations

1. **Performance**: Large documents with many machine tags may impact performance
2. **Parsing**: Complex quoted values with escape sequences need refinement
3. **Search**: No built-in search functionality for machine tags across vault
4. **Export**: Machine tags may not be preserved in all export formats

## Future Enhancements

1. **Search Integration**: Vault-wide machine tag search
2. **Autocomplete**: Smart suggestions based on existing tags
3. **Templates**: Predefined tag templates for common use cases
4. **Import/Export**: Dedicated machine tag import/export functionality
5. **Validation Rules**: Custom validation rules per namespace
6. **Tag Hierarchies**: Support for hierarchical namespaces
7. **API Integration**: Integration with external services (Flickr, etc.)
8. **Analytics**: Tag usage statistics and insights
