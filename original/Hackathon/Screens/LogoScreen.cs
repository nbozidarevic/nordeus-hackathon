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
    class LogoScreen : Screen
    {
        // Game Content
        ContentManager Content;

        Texture2D logoTexture;
        Texture2D blueBackground;
        float fTimer = 0.0f;

        public LogoScreen(ContentManager Content, EventHandler ScreenEvent)
            : base(ScreenEvent)
        {
            this.Content = Content;
            fTimer = 0.0f;
            logoTexture = Content.Load<Texture2D>(@"Assets\logo");
            blueBackground = new Texture2D(Game1.graphics.GraphicsDevice, 1, 1);
            blueBackground.SetData(new[] { new Color(28, 117, 188) });
        }

        // Update any object specific to the screen
        public override void Update(GameTime gameTime)
        {
            fTimer += (float)gameTime.ElapsedGameTime.TotalSeconds;
            if (fTimer > 3.0f)
            {
                ScreenEvent.Invoke("", new EventArgs());
            }
        }

        // Draw any objects specific to the screen
        public override void Draw(GameTime gameTime, SpriteBatch spriteBatch)
        {
            spriteBatch.Begin();

            float scale = 1;

            if (Game1.ViewportX < logoTexture.Width)
            {
                scale = (float)Game1.ViewportX / logoTexture.Width;
            }

            if (Game1.ViewportY < logoTexture.Height)
            {
                scale = Math.Min(scale, (float)Game1.ViewportY / logoTexture.Height);
            }

            spriteBatch.Draw(blueBackground, new Rectangle(0, 0, Game1.ViewportX, Game1.ViewportY), Color.White);
            spriteBatch.Draw(logoTexture, new Rectangle(Game1.ViewportX / 2 - (int)(logoTexture.Width * scale / 2) - 50, Game1.ViewportY / 2 - (int)(logoTexture.Height * scale / 2), (int)(logoTexture.Width * scale), (int)(logoTexture.Height * scale)), Color.White);

            spriteBatch.End();
        }
    }
}
