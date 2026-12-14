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
    class WinScreen : Screen
    {
        public static KeyboardControl KeyboardControl;

        // Game Content
        ContentManager Content;

        Texture2D message;
        Texture2D blueBackground;

        public WinScreen(ContentManager Content, EventHandler ScreenEvent)
            : base(ScreenEvent)
        {
            KeyboardControl = InGameScreen.KeyboardControl;
            this.Content = Content;

            message = Content.Load<Texture2D>(@"Assets\congrats");
            blueBackground = new Texture2D(Game1.graphics.GraphicsDevice, 1, 1);
            blueBackground.SetData(new[] { new Color(28, 117, 188) });
        }

        // Update any object specific to the screen
        public override void Update(GameTime gameTime)
        {
            Microsoft.Xna.Framework.Input.Keys key = Microsoft.Xna.Framework.Input.Keys.Space;
            
            if (KeyboardControl.KeyPressed(key))
            {
                ScreenEvent.Invoke("MENU", new EventArgs());
            }
            
            KeyboardControl.Update();
        }

        // Draw any objects specific to the screen
        public override void Draw(GameTime gameTime, SpriteBatch spriteBatch)
        {
            spriteBatch.Begin();

            float scale = 1;

            if (Game1.ViewportX < message.Width)
            {
                scale = (float)Game1.ViewportX / message.Width;
            }

            if (Game1.ViewportY < message.Height)
            {
                scale = Math.Min(scale, (float)Game1.ViewportY / message.Height);
            }

            spriteBatch.Draw(blueBackground, new Rectangle(0, 0, Game1.ViewportX, Game1.ViewportY), Color.White);
            spriteBatch.Draw(message, new Rectangle(Game1.ViewportX / 2 - (int)(message.Width * scale / 2), Game1.ViewportY / 2 - (int)(message.Height * scale / 2), (int)(message.Width * scale), (int)(message.Height * scale)), Color.White);

            spriteBatch.End();
        }
    }
}
