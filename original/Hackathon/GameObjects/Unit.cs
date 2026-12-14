using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using Microsoft.Xna.Framework;
using Hackathon.Screens;
using Microsoft.Xna.Framework.Graphics;
using Hackathon.Utility;

namespace Hackathon.GameObjects
{
    class Unit
    {
        public AnimatedSprite aaSprite;
        public Texture2D overlayTexture;

        public Vector2 absolutePosition;
        public float health;
        public float maxHealth;
        public int level;
        public int Width, Height;
        public int range;
        public int dropMoney;
        public int dropExp;

        public Color[] overlayColors;

        public int speed = 3;
        protected float fSpeedChangeDelay = 0.015f;
        protected float fSpeedDelayTimer = 0.0f;
        public float baseDamage;

        public int lastHit = -100;
        public bool shouldDrawHealth = false;

        public float fFireDelayTimer = 0.0f;
        public float fFireChangeDelay;

        public Unit()
        {
            dropExp = 73;
            dropMoney = 93;
            absolutePosition = new Vector2(0, 0);
            maxHealth = health = 100;
            level = 1;
            baseDamage = 3;
        }

        public Unit(Vector2 v, float h = 100, int l = 1)
        {
            dropExp = 73;
            dropMoney = 93;
            absolutePosition = v;
            maxHealth = health = h;
            level = l;
            baseDamage = 3;
        }

        public void hit(Projectile p, GameTime gameTime)
        {
            health -= p.baseDamage + baseDamage;
            lastHit = gameTime.TotalGameTime.Seconds;
        }

        public void GenerateOverlayColors()
        {
            int numOfPixels = Width * Height;

            overlayColors = new Color[numOfPixels];

            overlayTexture.GetData<Color>(0, new Rectangle(0, 0, Width, Height), overlayColors, 0, numOfPixels);
        }

        public void TranslateToPoint(Vector2 target)
        {
            Vector2 direction = target - getCenter();
            direction.Normalize();

            absolutePosition += direction * speed;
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
        }

        public Vector2 getCenter()
        {
            return new Vector2(X + Width / 2, Y + Height / 2);
        }

        #endregion

        public bool fCollisionWithMap()
        {
            if (X < 0 || X + Width > InGameScreen.map.Width || Y < 0 || Y + Height > InGameScreen.map.Height) return true;

            int numOfPixels = Width * Height;

            Color[] colors = new Color[numOfPixels];

            InGameScreen.map.mapOverlay.GetData<Color>(0, new Rectangle((int)X, (int)Y, Width, Height), colors, 0, numOfPixels);

            for (int x = 0; x < Height; x++)
            {
                for (int y = 0; y < Width; y++)
                {
                    if (colors[x * Width + y] == Color.White && overlayColors[x * Width + y].A != 0)
                    {
                        return true;
                    }
                }
            }

            return false;
        }

        public bool fCollisionWithProjectile(Projectile p)
        {   
            Rectangle rect1 = new Rectangle((int) X, (int)Y, Width, Height);

            if (!rect1.Intersects(new Rectangle((int) p.position.X, (int)p.position.Y, p.texture.Width, p.texture.Height))) return false;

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

        public bool Active { get; set; }

        public virtual void Fire()
        {
        }

        public Rectangle BoundingBox
        {
            get { return new Rectangle((int)X, (int)Y, Width, Height); }
        }
    }
}
