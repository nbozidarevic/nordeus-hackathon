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
    class Projectile
    {
        public AnimatedSprite aaSprite;

        public Vector2 direction;
        public Vector2 startPosition;
        public Vector2 position;
        public float baseDamage = 5;
        public float projectileSpeed = 5;
        public float range;
        public bool isPlayer = true;
        public Texture2D texture;

        public Projectile(Unit p, Texture2D texture)
        {
            aaSprite = new AnimatedSprite(texture, (int)p.X, (int)p.Y, texture.Width, texture.Height, 1); // TODO       

            if (isPlayer)
                position = new Vector2(p.absolutePosition.X+25, p.absolutePosition.Y+33);
            else
                position = new Vector2(p.absolutePosition.X, p.absolutePosition.Y);

            Vector2 drawVector = p.getDrawVector();
            direction = new Vector2(Game1.MouseX - drawVector.X-25, Game1.MouseY - drawVector.Y-33);
            direction.Normalize();
            direction *= projectileSpeed;
        }



        public Projectile(Vector2 pos, Vector2 dir, Texture2D texture)
        {
            aaSprite = new AnimatedSprite(texture, 0, 0, texture.Width, texture.Height, 1); // TODO
            this.texture = texture;

            range = 200;

            startPosition = position = pos;
            direction = dir;

            direction.Normalize();
        }

        private float getSpeed()
        {
            return projectileSpeed;
        }

        public void Update(GameTime gameTime)
        {
            // Update only when necessary
            position += direction * getSpeed();
        }

        public void Draw(SpriteBatch spriteBatch)
        {
            Vector2 drawVector = getDrawVector();

            // aaSprite.Draw(spriteBatch, (int)drawVector.X, (int)drawVector.Y, false, (float)Math.Atan2(direction.Y, direction.X), Vector2.Zero);
            aaSprite.Draw(spriteBatch, (int)drawVector.X, (int)drawVector.Y, false, (float)Math.Atan2(direction.Y, direction.X), new Vector2(texture.Width/2, texture.Height/2));
        }

        public Vector2 getDrawVector()
        {
            return position - InGameScreen.ScreenPosition;
        }

        public bool fCollisionWithMap()
        {
            if (position.X < 0 || position.X + texture.Width > InGameScreen.map.Width || position.Y < 0 || position.Y + texture.Height > InGameScreen.map.Height) return true;

            int numOfPixels = texture.Width * texture.Height;

            Color[] colors = new Color[numOfPixels];

            InGameScreen.map.mapOverlay.GetData<Color>(0, new Rectangle((int)position.X, (int)position.Y, texture.Width, texture.Height), colors, 0, numOfPixels);

            for (int x = 0; x < texture.Height; x++)
            {
                for (int y = 0; y < texture.Width; y++)
                {
                    if (colors[x * texture.Width + y] == Color.White)
                    {
                        return true;
                    }
                }
            }

            return false;
        }
    }
}
