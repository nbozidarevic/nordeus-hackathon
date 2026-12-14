using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using Hackathon.Utility;
using Microsoft.Xna.Framework.Content;
using Microsoft.Xna.Framework;
using Microsoft.Xna.Framework.Graphics;
using Microsoft.Xna.Framework.Input;

namespace Hackathon.Screens
{
    class MainMenuScreen : Screen
    {
        // Game Content
        ContentManager Content;

        Texture2D mainMenu;
        Texture2D blueBackground;

        public MainMenuScreen(ContentManager Content, EventHandler ScreenEvent)
            : base(ScreenEvent)
        {
            this.Content = Content;
            mainMenu = Content.Load<Texture2D>(@"Assets\main-menu");
            blueBackground = new Texture2D(Game1.graphics.GraphicsDevice, 1, 1);
            blueBackground.SetData(new[] { new Color(28,117,188) });
        }

        // Update any object specific to the screen
        public override void Update(GameTime gameTime)
        {
            if (Mouse.GetState().LeftButton == ButtonState.Pressed)
            {
                ScreenEvent.Invoke("QUEST", new EventArgs());
            }
            else if (Mouse.GetState().RightButton == ButtonState.Pressed)
            {
                ScreenEvent.Invoke("RUSH", new EventArgs());
            }
        }

        // Draw any objects specific to the screen
        public override void Draw(GameTime gameTime, SpriteBatch spriteBatch)
        {
            spriteBatch.Begin();

            float scale = 1;

            if (Game1.ViewportX < mainMenu.Width)
            {
                scale = (float)Game1.ViewportX / mainMenu.Width;
            }

            if (Game1.ViewportY < mainMenu.Height)
            {
                scale = Math.Min(scale, (float)Game1.ViewportY / mainMenu.Height);
            }

            spriteBatch.Draw(blueBackground, new Rectangle(0, 0, Game1.ViewportX, Game1.ViewportY), Color.White);
            spriteBatch.Draw(mainMenu, new Rectangle(Game1.ViewportX / 2 - (int)(mainMenu.Width * scale / 2), 0, (int)(mainMenu.Width * scale), (int)(mainMenu.Height * scale)), Color.White);

            spriteBatch.End();
        }
    }
}
