using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using Microsoft.Xna.Framework;
using Microsoft.Xna.Framework.Graphics;
using Hackathon.Screens;

namespace Hackathon.GameObjects
{
    class Tower : Building
    {
        float fFireDelayTimer;
        float fFireChangeDelay = 0.15f;

        public int Range { get; set; }

        public Tower(Texture2D texture, Texture2D overlay, int Width, int Height, Vector2 position, int FrameCount, int health = 500)
            : base(texture, overlay, Width, Height, position, FrameCount)
        {
            aaSprite.IsAnimating = true;
            this.Width = Width;
            this.Height = Height;
            Range = 300;
            this.health = maxHealth = health;

            fFireDelayTimer = 0.0f;

            GenerateOverlayColors();
        }

        #region XNA Methods

        public override void Update(GameTime gameTime)
        {
            base.Update(gameTime);

            fFireDelayTimer += (float)gameTime.ElapsedGameTime.TotalSeconds;
            if (fFireDelayTimer > fFireChangeDelay)
            {
                if ((InGameScreen.player.absolutePosition - this.absolutePosition).Length() < Range)
                {
                    Fire();
                }

                fFireDelayTimer = 0.0f;
            }
        }

        #endregion

        public void Fire()
        {
            Player player = InGameScreen.player;

            Vector2 position = new Vector2(absolutePosition.X + Width / 2, absolutePosition.Y + Height / 2);
            Vector2 direction = new Vector2(player.absolutePosition.X + 25 - X - Width/2, player.absolutePosition.Y + 33 - Y - Height/2);

            if (direction.Length() < 0.1) return;

            direction.Normalize();

            Projectile p = new Projectile(position, direction, InGameScreen.TowerBulletTexture);
            p.isPlayer = false;
            p.range = 5000;
            InGameScreen.projectiles.Add(p);
        }
    }
}
