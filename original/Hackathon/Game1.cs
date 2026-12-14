using System;
using System.Collections.Generic;
using System.Linq;
using Microsoft.Xna.Framework;
using Microsoft.Xna.Framework.Audio;
using Microsoft.Xna.Framework.Content;
using Microsoft.Xna.Framework.GamerServices;
using Microsoft.Xna.Framework.Graphics;
using Microsoft.Xna.Framework.Input;
using Microsoft.Xna.Framework.Media;
using Hackathon.Screens;
using Hackathon.Utility;

namespace Hackathon
{
    /// <summary>
    /// This is the main type for your game
    /// </summary>
    public class Game1 : Microsoft.Xna.Framework.Game
    {
        public static Hackathon.Utility.KeyboardControl keyboardControl;

        public static int ViewportX = 1280;
        public static int ViewportY = 720;

        public static int MouseX = 0;
        public static int MouseY = 0;

        public static GraphicsDeviceManager graphics;
        SpriteBatch spriteBatch;
        public static SpriteFont spriteFont;
        
        #region Screens

        LogoScreen logoScreen;
        MainMenuScreen mainMenuScreen;
        InGameScreen InGameScreen;
        WinScreen winScreen;
        GameOverScreen gameOverScreen;
        Screen CurrentScreen;

        #endregion

        public Game1()
        {
            graphics = new GraphicsDeviceManager(this);
            Window.AllowUserResizing = true;
            Window.ClientSizeChanged += new EventHandler<EventArgs>(Window_SizeChanged);
            //this.IsMouseVisible = true;
            Content.RootDirectory = "Content";
            keyboardControl = new KeyboardControl();
        }

        void Window_SizeChanged(object sender, EventArgs e)
        {
            ViewportX = GraphicsDevice.Viewport.Width;
            ViewportY = GraphicsDevice.Viewport.Height;
        }

        /// <summary>
        /// Allows the game to perform any initialization it needs to before starting to run.
        /// This is where it can query for any required services and load any non-graphic
        /// related content.  Calling base.Initialize will enumerate through any components
        /// and initialize them as well.
        /// </summary>
        protected override void Initialize()
        {
            // TODO: Add your initialization logic here
            graphics.PreferredBackBufferHeight = 720;
            graphics.PreferredBackBufferWidth = 1280;
            graphics.ApplyChanges();
            
            base.Initialize();
        }

        /// <summary>
        /// LoadContent will be called once per game and is the place to load
        /// all of your content.
        /// </summary>
        protected override void LoadContent()
        {
            // Create a new SpriteBatch, which can be used to draw textures.
            spriteBatch = new SpriteBatch(GraphicsDevice);
            spriteFont = Content.Load<SpriteFont>(@"Assets/font");

            logoScreen = new LogoScreen(this.Content, LogoScreenEvent);
            mainMenuScreen = new MainMenuScreen(this.Content, MainMenuScreenEvent);
            InGameScreen = new InGameScreen(this.Content, InGameScreenEvent);
            winScreen = new WinScreen(this.Content, WinGameScreenEvent);
            gameOverScreen = new GameOverScreen(this.Content, GameOverScreenEvent);

            CurrentScreen = logoScreen;
            
        }

        /// <summary>
        /// UnloadContent will be called once per game and is the place to unload
        /// all content.
        /// </summary>
        protected override void UnloadContent()
        {
            // TODO: Unload any non ContentManager content here
        }

        #region Screen Events

        public void LogoScreenEvent(Object obj, EventArgs e)
        {
            CurrentScreen = mainMenuScreen;
        }

        public void InGameScreenEvent(Object obj, EventArgs e)
        {
            string s = obj as string;
            MediaPlayer.Stop();

            if (s.Equals("WIN"))
            {
                CurrentScreen = winScreen;
                return;
            }
            else if (s.Equals("LOSE"))
            {
                CurrentScreen = gameOverScreen;
                return;
            }
            else if (s.Equals("ESC"))
            {
                CurrentScreen = mainMenuScreen;
                return;
            }

            CurrentScreen = mainMenuScreen;
        }

        public void MainMenuScreenEvent(Object obj, EventArgs e)
        {
            string s = obj as string;

            if (s.Equals("QUEST"))
            {
                InGameScreen.Rush = false;
                InGameScreen.Restart();
                CurrentScreen = InGameScreen;
            }
            else if (s.Equals("RUSH"))
            {
                InGameScreen.Rush = true;
                InGameScreen.Restart();
                CurrentScreen = InGameScreen;
            }

            //CurrentScreen = InGameScreen;
        }

        public void GameOverScreenEvent(Object obj, EventArgs e)
        {
            string s = obj as string;

            CurrentScreen = mainMenuScreen;
        }

        public void WinGameScreenEvent(Object obj, EventArgs e)
        {
            string s = obj as string;

            CurrentScreen = mainMenuScreen;
        }

        #endregion

        /// <summary>
        /// Allows the game to run logic such as updating the world,
        /// checking for collisions, gathering input, and playing audio.
        /// </summary>
        /// <param name="gameTime">Provides a snapshot of timing values.</param>
        protected override void Update(GameTime gameTime)
        {
            // Allows the game to exit
            if (GamePad.GetState(PlayerIndex.One).Buttons.Back == ButtonState.Pressed)
                this.Exit();

            // TODO: Add your update logic here
            CurrentScreen.Update(gameTime);
            base.Update(gameTime);
        }

        /// <summary>
        /// This is called when the game should draw itself.
        /// </summary>
        /// <param name="gameTime">Provides a snapshot of timing values.</param>
        protected override void Draw(GameTime gameTime)
        {
            GraphicsDevice.Clear(Color.CornflowerBlue);

            // TODO: Add your drawing code here
            CurrentScreen.Draw(gameTime, spriteBatch);

            base.Draw(gameTime);
        }
    }
}
