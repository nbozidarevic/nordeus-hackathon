using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using Microsoft.Xna.Framework.Graphics;
using Microsoft.Xna.Framework.Content;
using Microsoft.Xna.Framework;
using Hackathon.Screens;

namespace Hackathon.GameObjects
{
    class MiniMap
    {
        public Texture2D mapTexture;
        private Texture2D playerTexture;
        public Texture2D creepTexture;
        public Texture2D towerTexture;
        public Texture2D barrackTexture;

        int iBackgroundWidth;
        int iBackgroundHeight;

        Vector2 position;

        public MiniMap(ContentManager content, string texturePath)
        {
            mapTexture = content.Load<Texture2D>(texturePath);
            playerTexture = content.Load<Texture2D>(@"Assets/Maps/playerMinimap");

            creepTexture = new Texture2D(Game1.graphics.GraphicsDevice, 1, 1);
            creepTexture.SetData(new[] { Color.Red });
            towerTexture = new Texture2D(Game1.graphics.GraphicsDevice, 1, 1);
            towerTexture.SetData(new[] { Color.Blue });
            barrackTexture = new Texture2D(Game1.graphics.GraphicsDevice, 1, 1);
            barrackTexture.SetData(new[] { Color.Pink });

            iBackgroundWidth = mapTexture.Width;
            iBackgroundHeight = mapTexture.Height;
        }

        public void Draw(SpriteBatch spriteBatch)
        {
            float d = MathHelper.Min(Game1.ViewportY, Game1.ViewportX);
            float dist = MathHelper.Max(Game1.ViewportY, Game1.ViewportX);
            d /= 1000;
            d = MathHelper.Clamp(d, 0, 1);
            position = new Vector2(0, Game1.ViewportY - (int)(Height*d));

            // Draw map

            Rectangle destinationRectangle = new Rectangle((int)position.X, (int)position.Y, (int)(Width * d), (int)(Height * d));
            spriteBatch.Draw(mapTexture, destinationRectangle, Color.White * 0.5f);
            
            // Draw enemies

            foreach (Tower t in InGameScreen.towers)
            {
                if ((t.absolutePosition - InGameScreen.player.absolutePosition).Length() > dist)
                {
                    //continue;
                }

                Rectangle dest = new Rectangle(Width * (int)(t.X * d) / InGameScreen.map.Width,
                    Height * (int)(t.Y * d) / InGameScreen.map.Height + Game1.ViewportY - (int)(Height * d),
                    (int)(t.Width * Width * d / InGameScreen.map.Width), (int)(t.Height * Height * d / InGameScreen.map.Height));

                spriteBatch.Draw(towerTexture, dest, Color.White);
            }

            foreach (Barrack b in InGameScreen.barracks)
            {
                if ((b.absolutePosition - InGameScreen.player.absolutePosition).Length() > dist)
                {
                    //continue;
                }

                Rectangle dest = new Rectangle(Width * (int)(b.X * d) / InGameScreen.map.Width,
                    Height * (int)(b.Y * d) / InGameScreen.map.Height + Game1.ViewportY - (int)(Height * d),
                    (int)(b.Width * Width * d / InGameScreen.map.Width), (int)(b.Height * Height * d / InGameScreen.map.Height));

                spriteBatch.Draw(barrackTexture, dest, Color.White);
            }

            foreach (Creep c in InGameScreen.creeps)
            {
                if ((c.absolutePosition - InGameScreen.player.absolutePosition).Length() > dist)
                {
                    //continue;
                }

                Rectangle dest = new Rectangle(Width * (int)(c.X * d) / InGameScreen.map.Width,
                    Height * (int)(c.Y * d) / InGameScreen.map.Height + Game1.ViewportY - (int)(Height * d), 3, 3);

                spriteBatch.Draw(creepTexture, dest, Color.White);
            }

            // Draw player

            DrawPlayer(spriteBatch, d);
        }

        private void DrawPlayer(SpriteBatch spriteBatch, float scale)
        {
            Rectangle dest = new Rectangle(Width * (int)(InGameScreen.player.X * scale) / InGameScreen.map.Width,
                Height * (int)(InGameScreen.player.Y * scale) / InGameScreen.map.Height + Game1.ViewportY - (int)(Height * scale), playerTexture.Width, playerTexture.Height);

            spriteBatch.Draw(playerTexture, dest, Color.White);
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
