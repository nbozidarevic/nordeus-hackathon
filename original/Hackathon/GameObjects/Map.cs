using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using Microsoft.Xna.Framework;
using Microsoft.Xna.Framework.Content;
using Microsoft.Xna.Framework.Graphics;
using Hackathon.Screens;

namespace Hackathon.GameObjects
{
    class Map
    {
        public Texture2D mapTexture;
        public Texture2D mapOverlay;

        int iBackgroundWidth;
        int iBackgroundHeight;

        public Map(ContentManager content, string texturePath, string overlayPath)
        {
            mapTexture = content.Load<Texture2D>(texturePath);
            mapOverlay = content.Load<Texture2D>(overlayPath);

            iBackgroundWidth = mapTexture.Width;
            iBackgroundHeight = mapTexture.Height;
        }

        public void Draw(SpriteBatch spriteBatch){
            spriteBatch.Draw(mapTexture, Vector2.Zero, SourceRectangle, Color.White);

            int range = InGameScreen.player.GetRange() + 50;
            int x = (int)(InGameScreen.player.getDrawVector().X + InGameScreen.player.Width / 2 - range);
            int y = (int)(InGameScreen.player.getDrawVector().Y + InGameScreen.player.Height / 2 - range);

            spriteBatch.Draw(InGameScreen.rangeTexture, new Rectangle(x, y, 2*range, 2*range), Color.White);
        }

        public Rectangle SourceRectangle
        {
            get { return new Rectangle((int)InGameScreen.ScreenPosition.X, (int)InGameScreen.ScreenPosition.Y, Game1.ViewportX, Game1.ViewportY); }
        }

        public int Height
        {
            get { return iBackgroundHeight; }
        }

        public int Width
        {
            get { return iBackgroundWidth; }
        }
    }
}
