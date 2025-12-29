// auth.js - Handles all authentication and progress sync logic

class AuthModule {
  constructor(app) {
    this.app = app;
    this.user = null;
    this.isLoggedIn = false;
    this.authInitialized = false;
  }

  /**
   * Initializes the Supabase session and detects OAuth redirects
   */
  async initialize() {
    try {
      const supabase = window.supabaseClient;
      if (!supabase) {
        console.error('Supabase client not found!');
        this.authInitialized = true;
        return false;
      }

      console.log('🔄 Initializing Imperial Auth...');

      const urlParams = new URLSearchParams(window.location.search);
      const hashParams = new URLSearchParams(window.location.hash.substring(1));
      const error = urlParams.get('error') || hashParams.get('error');
      
      if (error) {
        console.error('❌ OAuth error detected:', error);
        window.history.replaceState({}, document.title, window.location.pathname);
      }
      
      console.log('🔍 Checking for existing campaign session...');
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      
      if (session && session.user) {
        this.user = session.user;
        this.isLoggedIn = true;
        console.log('✅ COMMANDER LOGGED IN:', this.user.email);
        
        if (urlParams.has('code') || urlParams.has('access_token')) {
          window.history.replaceState({}, document.title, window.location.pathname);
        }
        
        await this.loadCloudProgress();
      } else {
        console.log('ℹ️ No cloud session - using local camp records');
      }
      
      this.setupAuthListener();
      this.authInitialized = true;
      return true;
    } catch (e) {
      console.error('❌ Auth initialization error:', e);
      this.authInitialized = true;
      return false;
    }
  }

  /**
   * Listens for changes in the login state
   */
  setupAuthListener() {
    const supabase = window.supabaseClient;
    if (!supabase) return;

    supabase.auth.onAuthStateChange(async (event, session) => {
      console.log('Auth event:', event);
      
      if (event === 'INITIAL_SESSION' && this.isLoggedIn) return;
      
      const wasLoggedIn = this.isLoggedIn;
      this.user = session?.user ?? null;
      this.isLoggedIn = !!this.user;

      if (event === 'SIGNED_IN' || (event === 'INITIAL_SESSION' && this.isLoggedIn)) {
        if (!wasLoggedIn) {
          console.log('✓ Signed in, synchronizing archives...');
          await this.loadCloudProgress();
          this.app.render();
        }
      } else if (event === 'SIGNED_OUT') {
        console.log('✓ Signed out of the Praetorian Guard');
        this.app.render();
      }
    });
  }

  /**
   * Pulls Glory and Rank data from the cloud
   */
  async loadCloudProgress() {
    try {
      console.log('📥 Requesting cloud progress...');
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Sync timeout')), 10000)
      );
      
      const progress = await Promise.race([loadProgress(), timeoutPromise]);
      
      if (progress) {
        console.log('✓ Cloud records found:', progress);
        this.app.legionMerits = {
          master_merit: progress.master_merit || 0,
          lichess_merit: progress.lichess_merit || 0
        };
        this.app.gamesPlayed = progress.games_played || 0;
        this.app.recentBattleRanksMaster = progress.recent_battle_ranks_master || [];
        this.app.recentBattleRanksLichess = progress.recent_battle_ranks_lichess || [];
        this.app.saveToLocalStorage();
      } else {
        console.log('ℹ️ No cloud records found, uploading current progress...');
        await this.saveCloudProgress();
      }
    } catch (e) {
      console.error('❌ Cloud load error:', e);
    }
  }

  /**
   * Pushes current session data to the Supabase database
   */
  async saveCloudProgress() {
    if (!this.isLoggedIn) return;

    try {
      const progress = {
        master_merit: this.app.legionMerits.master_merit || 0,
        lichess_merit: this.app.legionMerits.lichess_merit || 0,
        games_played: this.app.gamesPlayed,
        recent_battle_ranks_master: this.app.recentBattleRanksMaster,
        recent_battle_ranks_lichess: this.app.recentBattleRanksLichess
      };

      const result = await saveProgress(progress);
      if (result && result.success) console.log('✓ Cloud save successful');
    } catch (e) {
      console.error('❌ Cloud save error:', e);
    }
  }

  async handleSignIn() {
    await signInWithGoogle();
  }

  async handleSignOut() {
    await signOut();
    this.user = null;
    this.isLoggedIn = false;
    this.app.render();
  }

  /**
   * Renders the Login/Logout section in the menu
   */
  renderAuthSection() {
    if (this.isLoggedIn) {
      return `
        <div style="text-align:center;margin:20px 0;">
          <strong style="color:var(--gold);">✓ Commander ${this.user.email.split('@')[0]} Synced</strong><br>
          <button class="btn-tactical" style="margin-top:10px; min-height:36px; padding: 5px 15px;" onclick="app.auth.handleSignOut()">
            Abandon Rank
          </button>
        </div>
      `;
    } else {
      return `
        <div style="text-align:center;margin:20px 0;">
          <button class="btn-tactical" onclick="app.auth.handleSignIn()">
            🔐 Secure Rank via Google
          </button>
          <p style="font-size:0.75rem; color:#888; margin-top:10px; font-style:italic;">
            Records are held locally until the Eagle is secured.
          </p>
        </div>
      `;
    }
  }
}