import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { TUI_OPTIONS } from '@taiga-ui/core';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([]), { provide: TUI_OPTIONS, useValue: { apis: 'stable' } }],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render title', async () => {
    // jsdom has no matchMedia, which Taiga's dark-mode token reads.
    vi.stubGlobal('matchMedia', () => ({
      matches: false, addEventListener() {}, removeEventListener() {},
    }));
    onTestFinished(() => { vi.unstubAllGlobals(); });
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.title')?.textContent).toContain('Swarmer Finance');
  });
});
