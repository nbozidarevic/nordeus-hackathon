using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using Hackathon.Utility;
using Microsoft.Xna.Framework.Graphics;
using Microsoft.Xna.Framework;
using Hackathon.Screens;

namespace Hackathon.GameObjects
{
    class Building
    {
        public AnimatedSprite aaSprite;
        public Texture2D overlayTexture;

        public Vector2 absolutePosition;
        public int Width, Height;
        public Color[] overlayColors;

        public float health;
        public float maxHealth;

        public int lastHit = -100;
        public bool shouldDrawHealth = false;

        public Building(Texture2D texture, Texture2D overlay, int Width, int Height, Vector2 position, int FrameCount)
        {
            this.Width = Width;
            this.Height = Height;          
            this.overlayTexture = overlay;
            aaSprite = new AnimatedSprite(texture, 0, 0, Width, Height, FrameCount);
            aaSprite.IsAnimating = true;
            absolutePosition = position;
        }

        public void hit(Projectile p, GameTime gameTime)
        {
            health -= p.baseDamage;
            lastHit = gameTime.TotalGameTime.Seconds;
        }

        #region XNA Methods

        public virtual void Update(GameTime gameTime)
        {
            aaSprite.Update(gameTime);

            if (gameTime.TotalGameTime.Seconds - lastHit < 5)
                shouldDrawHealth = true;
            else
                shouldDrawHealth = false;
        }

        public virtual void Draw(SpriteBatch spriteBatch)
        {
            Vector2 v = getDrawVector();
            aaSprite.Draw(spriteBatch, (int)v.X, (int)v.Y, false);

            int top = (((int)v.Y - 10) > 0) ? (int)v.Y - 10 : (int)v.Y + Height + 3;

            if (shouldDrawHealth)
            {
                spriteBatch.Draw(InGameScreen.healthBlack, new Rectangle((int)v.X, top, Width, 7), Color.Chocolate);
                if (health / maxHealth > 0.2)
                    spriteBatch.Draw(InGameScreen.healthGreen, new Rectangle((int)v.X + 1, top+1, (int)((Width - 2) * (health / maxHealth)), 5), Color.Chocolate);
                else
                    spriteBatch.Draw(InGameScreen.healthRed, new Rectangle((int)v.X + 1, top+1, (int)((Width - 2) * (health / maxHealth)), 5), Color.Chocolate);
            }
        }

        #endregion

        public void GenerateOverlayColors()
        {
            int numOfPixels = Width * Height;

            overlayColors = new Color[numOfPixels];

            overlayTexture.GetData<Color>(0, new Rectangle(0, 0, Width, Height), overlayColors, 0, numOfPixels);
        }

        public Vector2 getDrawVector()
        {
            // Returns position relative to screen
            return absolutePosition - InGameScreen.ScreenPosition;
        }

        public float X
        {
            get { return absolutePosition.X; }
            set { absolutePosition.X = value; }
        }

        public float Y
        {
            get { return absolutePosition.Y; }
            set { absolutePosition.Y = value; }
        }

        public Vector2 getCenter()
        {
            return new Vector2(X + Width / 2, Y + Height / 2);
        }

        public bool Active { get; set; }

        public bool fCollisionWithProjectile(Projectile p)
        {
            Rectangle rect1 = new Rectangle((int)X, (int)Y, Width, Height);

            if (!rect1.Intersects(new Rectangle((int)p.position.X, (int)p.position.Y, p.texture.Width, p.texture.Height))) return false;

            int numOfPixels = p.texture.Width * p.texture.Height;

            Color[] colors = new Color[numOfPixels];

            Vector2 offset = p.position - absolutePosition;

            p.texture.GetData<Color>(0, new Rectangle(0, 0, p.texture.Width, p.texture.Height), colors, 0, numOfPixels);

            for (int x = 0; x < p.texture.Height; x++)
            {
                for (int y = 0; y < p.texture.Width; y++)
                {
                    /*if (colors[x * Width + y] == Color.White && overlayColors[x * Width + y].A != 0)
                    {
                        return true;
                    }*/

                    int px = x + (int)offset.X; int py = y + (int)offset.Y;

                    if (px >= 0 && px < Height && py >= 0 && py < Width)
                    {
                        if (overlayColors[px * Width + py].A != 0)
                        {
                            if (colors[x * p.texture.Width + y].A != 0)
                            {
                                return true;
                            }
                        }
                    }
                }
            }

            return false;
        }
    }
}
