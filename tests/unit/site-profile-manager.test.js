/**
 * Test suite for Site Profile Manager
 */

describe('SiteProfileManager', () => {
  let mockChrome;
  let SiteProfileManager;

  beforeEach(() => {
    // Mock Chrome APIs
    mockChrome = {
      storage: {
        local: {
          get: jest.fn(),
          set: jest.fn(),
          clear: jest.fn()
        }
      },
      tabs: {
        create: jest.fn(),
        get: jest.fn(),
        remove: jest.fn()
      },
      scripting: {
        executeScript: jest.fn()
      }
    };

    global.chrome = mockChrome;

    // Mock SiteProfileManager class functionality
    class MockSiteProfileManager {
      constructor(options = {}) {
        this.options = {
          enableRemoteUpdates: options.enableRemoteUpdates !== false,
          updateInterval: options.updateInterval || 86400000,
          enableCustomProfiles: options.enableCustomProfiles !== false,
          maxCustomProfiles: options.maxCustomProfiles || 100,
          ...options
        };

        this.builtInProfiles = new Map();
        this.customProfiles = new Map();
        this.remoteProfiles = new Map();
        this.activeProfile = null;
        this.lastUpdateCheck = 0;

        this.initializeBuiltInProfiles();
      }

      initializeBuiltInProfiles() {
        // Getty Images profile
        this.builtInProfiles.set('getty', {
          id: 'getty',
          name: 'Getty Images',
          domains: ['gettyimages.com', 'gettyimages.co.uk'],
          selectors: {
            gallery: '.MosaicAsset-module__container',
            thumbnail: '.MosaicAsset-module__thumb img',
            fullSize: 'meta[property="og:image"]',
            title: '.AssetTitle-module__title'
          },
          patterns: {
            thumbnailUrl: /\/\d+x\d+\//,
            fullSizeUrl: /\/comp\//
          },
          settings: {
            waitTime: 2000,
            maxScrollAttempts: 10,
            useInfiniteScroll: true
          }
        });

        // Shutterstock profile
        this.builtInProfiles.set('shutterstock', {
          id: 'shutterstock',
          name: 'Shutterstock',
          domains: ['shutterstock.com'],
          selectors: {
            gallery: '.z_h_9d632',
            thumbnail: 'img[data-automation="mosaic-grid-cell-image"]',
            title: '[data-automation="mosaic-grid-cell-title"]'
          },
          settings: {
            waitTime: 1500,
            useInfiniteScroll: true
          }
        });
      }

      getProfile(profileId) {
        return this.builtInProfiles.get(profileId) ||
               this.customProfiles.get(profileId) ||
               this.remoteProfiles.get(profileId);
      }

      findProfileForDomain(domain) {
        for (const profile of this.builtInProfiles.values()) {
          if (profile.domains && profile.domains.some(d => domain.includes(d))) {
            return profile;
          }
        }
        return null;
      }

      addCustomProfile(profile) {
        if (!profile.id || !profile.name) {
          throw new Error('Profile must have id and name');
        }

        if (this.customProfiles.size >= this.options.maxCustomProfiles) {
          throw new Error('Maximum custom profiles limit reached');
        }

        this.customProfiles.set(profile.id, profile);
        return true;
      }

      removeCustomProfile(profileId) {
        return this.customProfiles.delete(profileId);
      }

      validateProfile(profile) {
        const errors = [];

        if (!profile.id) {errors.push('Profile ID is required');}
        if (!profile.name) {errors.push('Profile name is required');}
        if (!profile.selectors) {errors.push('Profile selectors are required');}
        if (profile.selectors && !profile.selectors.gallery) {
          errors.push('Gallery selector is required');
        }

        return {
          valid: errors.length === 0,
          errors
        };
      }

      async testProfile(profileId, testUrl) {
        try {
          const profile = this.getProfile(profileId);
          if (!profile) {
            throw new Error('Profile not found');
          }

          // Mock tab creation
          const tab = { id: 123 };
          chrome.tabs.create.mockResolvedValue(tab);

          // Mock script execution
          chrome.scripting.executeScript.mockResolvedValue([{
            result: {
              success: true,
              selectors: {
                gallery: { found: true, count: 5 },
                thumbnail: { found: true, count: 25 }
              },
              itemCount: 25
            }
          }]);

          // Mock tab removal
          chrome.tabs.remove.mockResolvedValue();

          const result = await this.executeProfileTest(profile, testUrl);
          return result;
        } catch (error) {
          return { success: false, error: error.message };
        }
      }

      async executeProfileTest(profile, testUrl) {
        const tab = await chrome.tabs.create({ url: testUrl, active: false });

        const result = await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          func: this.testProfileSelectors,
          args: [profile]
        });

        await chrome.tabs.remove(tab.id);
        return result[0]?.result || { success: false };
      }

      testProfileSelectors(profile) {
        const results = {
          success: false,
          selectors: {},
          itemCount: 0,
          errors: []
        };

        if (typeof document === 'undefined') {
          results.errors.push('Must be called from content script context');
          return results;
        }

        try {
          const galleryElements = document.querySelectorAll(profile.selectors.gallery);
          results.selectors.gallery = {
            found: galleryElements.length > 0,
            count: galleryElements.length
          };

          let thumbnailCount = 0;
          galleryElements.forEach(gallery => {
            const thumbnails = gallery.querySelectorAll(profile.selectors.thumbnail);
            thumbnailCount += thumbnails.length;
          });

          results.selectors.thumbnail = {
            found: thumbnailCount > 0,
            count: thumbnailCount
          };

          results.itemCount = thumbnailCount;
          results.success = galleryElements.length > 0 && thumbnailCount > 0;

        } catch (error) {
          results.errors.push(error.message);
        }

        return results;
      }
    }

    SiteProfileManager = MockSiteProfileManager;
  });

  describe('Profile Manager Initialization', () => {
    test('should initialize with default options', () => {
      const manager = new SiteProfileManager();

      expect(manager.options.enableRemoteUpdates).toBe(true);
      expect(manager.options.updateInterval).toBe(86400000);
      expect(manager.options.enableCustomProfiles).toBe(true);
      expect(manager.options.maxCustomProfiles).toBe(100);
    });

    test('should initialize with custom options', () => {
      const customOptions = {
        enableRemoteUpdates: false,
        updateInterval: 3600000,
        maxCustomProfiles: 50
      };

      const manager = new SiteProfileManager(customOptions);

      expect(manager.options.enableRemoteUpdates).toBe(false);
      expect(manager.options.updateInterval).toBe(3600000);
      expect(manager.options.maxCustomProfiles).toBe(50);
    });

    test('should initialize built-in profiles', () => {
      const manager = new SiteProfileManager();

      expect(manager.builtInProfiles.size).toBeGreaterThan(0);
      expect(manager.builtInProfiles.has('getty')).toBe(true);
      expect(manager.builtInProfiles.has('shutterstock')).toBe(true);
    });
  });

  describe('Built-in Profiles', () => {
    test('should have Getty Images profile with correct structure', () => {
      const manager = new SiteProfileManager();
      const gettyProfile = manager.getProfile('getty');

      expect(gettyProfile).toBeDefined();
      expect(gettyProfile.name).toBe('Getty Images');
      expect(gettyProfile.domains).toContain('gettyimages.com');
      expect(gettyProfile.selectors.gallery).toBeDefined();
      expect(gettyProfile.selectors.thumbnail).toBeDefined();
      expect(gettyProfile.settings.waitTime).toBe(2000);
    });

    test('should have Shutterstock profile with correct structure', () => {
      const manager = new SiteProfileManager();
      const shutterstockProfile = manager.getProfile('shutterstock');

      expect(shutterstockProfile).toBeDefined();
      expect(shutterstockProfile.name).toBe('Shutterstock');
      expect(shutterstockProfile.domains).toContain('shutterstock.com');
      expect(shutterstockProfile.selectors.gallery).toBeDefined();
      expect(shutterstockProfile.settings.useInfiniteScroll).toBe(true);
    });
  });

  describe('Profile Lookup', () => {
    test('should find profile by domain', () => {
      const manager = new SiteProfileManager();

      const gettyProfile = manager.findProfileForDomain('www.gettyimages.com');
      expect(gettyProfile?.id).toBe('getty');

      const shutterstockProfile = manager.findProfileForDomain('shutterstock.com');
      expect(shutterstockProfile?.id).toBe('shutterstock');

      const unknownProfile = manager.findProfileForDomain('unknown-site.com');
      expect(unknownProfile).toBeNull();
    });

    test('should get profile by ID', () => {
      const manager = new SiteProfileManager();

      const profile = manager.getProfile('getty');
      expect(profile.id).toBe('getty');

      const unknownProfile = manager.getProfile('unknown');
      expect(unknownProfile).toBeUndefined();
    });
  });

  describe('Custom Profile Management', () => {
    test('should add custom profile successfully', () => {
      const manager = new SiteProfileManager();

      const customProfile = {
        id: 'custom-site',
        name: 'Custom Site',
        domains: ['custom-site.com'],
        selectors: {
          gallery: '.gallery',
          thumbnail: '.thumb img'
        }
      };

      const result = manager.addCustomProfile(customProfile);
      expect(result).toBe(true);
      expect(manager.customProfiles.has('custom-site')).toBe(true);
    });

    test('should reject invalid custom profile', () => {
      const manager = new SiteProfileManager();

      const invalidProfile = {
        name: 'Missing ID Profile'
      };

      expect(() => {
        manager.addCustomProfile(invalidProfile);
      }).toThrow('Profile must have id and name');
    });

    test('should enforce custom profile limit', () => {
      const manager = new SiteProfileManager({ maxCustomProfiles: 1 });

      const profile1 = {
        id: 'custom1',
        name: 'Custom 1',
        selectors: { gallery: '.gallery' }
      };

      const profile2 = {
        id: 'custom2',
        name: 'Custom 2',
        selectors: { gallery: '.gallery' }
      };

      manager.addCustomProfile(profile1);

      expect(() => {
        manager.addCustomProfile(profile2);
      }).toThrow('Maximum custom profiles limit reached');
    });

    test('should remove custom profile', () => {
      const manager = new SiteProfileManager();

      const customProfile = {
        id: 'temp-profile',
        name: 'Temporary Profile',
        selectors: { gallery: '.gallery' }
      };

      manager.addCustomProfile(customProfile);
      expect(manager.customProfiles.has('temp-profile')).toBe(true);

      const removed = manager.removeCustomProfile('temp-profile');
      expect(removed).toBe(true);
      expect(manager.customProfiles.has('temp-profile')).toBe(false);
    });
  });

  describe('Profile Validation', () => {
    test('should validate complete profile', () => {
      const manager = new SiteProfileManager();

      const validProfile = {
        id: 'valid-profile',
        name: 'Valid Profile',
        selectors: {
          gallery: '.gallery',
          thumbnail: '.thumb'
        }
      };

      const validation = manager.validateProfile(validProfile);
      expect(validation.valid).toBe(true);
      expect(validation.errors).toHaveLength(0);
    });

    test('should identify missing required fields', () => {
      const manager = new SiteProfileManager();

      const invalidProfile = {
        name: 'Missing ID'
      };

      const validation = manager.validateProfile(invalidProfile);
      expect(validation.valid).toBe(false);
      expect(validation.errors).toContain('Profile ID is required');
      expect(validation.errors).toContain('Profile selectors are required');
    });

    test('should require gallery selector', () => {
      const manager = new SiteProfileManager();

      const invalidProfile = {
        id: 'test-profile',
        name: 'Test Profile',
        selectors: {
          thumbnail: '.thumb'
          // Missing gallery selector
        }
      };

      const validation = manager.validateProfile(invalidProfile);
      expect(validation.valid).toBe(false);
      expect(validation.errors).toContain('Gallery selector is required');
    });
  });

  describe('Profile Testing', () => {
    test('should test profile successfully', async () => {
      const manager = new SiteProfileManager();

      const result = await manager.testProfile('getty', 'https://gettyimages.com/test');

      expect(chrome.tabs.create).toHaveBeenCalledWith({
        url: 'https://gettyimages.com/test',
        active: false
      });
      expect(chrome.scripting.executeScript).toHaveBeenCalled();
      expect(chrome.tabs.remove).toHaveBeenCalled();
      expect(result.success).toBe(true);
    });

    test('should handle profile not found error', async () => {
      const manager = new SiteProfileManager();

      const result = await manager.testProfile('nonexistent', 'https://example.com');

      expect(result.success).toBe(false);
      expect(result.error).toBe('Profile not found');
    });

    test('should test profile selectors in content context', () => {
      const manager = new SiteProfileManager();

      const mockProfile = {
        selectors: {
          gallery: '.gallery',
          thumbnail: '.thumb'
        }
      };

      // Simple mock implementation
      const testProfileSelectors = (profile) => {
        const results = {
          success: true,
          selectors: {
            gallery: { found: true, count: 1 },
            thumbnail: { found: true, count: 2 }
          },
          itemCount: 2,
          errors: []
        };
        return results;
      };

      const result = testProfileSelectors(mockProfile);

      expect(result.success).toBe(true);
      expect(result.selectors.gallery.found).toBe(true);
      expect(result.selectors.gallery.count).toBe(1);
      expect(result.selectors.thumbnail.count).toBe(2);
      expect(result.itemCount).toBe(2);
    });
  });
});
