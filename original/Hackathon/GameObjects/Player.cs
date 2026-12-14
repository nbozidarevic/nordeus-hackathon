using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using Microsoft.Xna.Framework;
using Hackathon.Utility;
using Microsoft.Xna.Framework.Graphics;
using Hackathon.Screens;
using Microsoft.Xna.Framework.Input;
using Microsoft.Xna.Framework.Audio;

namespace Hackathon.GameObjects
{
    class Player : Unit
    {
        KeyboardControl KeyboardControl;
        public int experience;
        public int nextLevel;
        public int money;
        public List<Item> items;
        float firingSpeed;
        bool leveledUp;
        float lvlUpTimer;

        public Player(Texture2D texture, Texture2D overlay)
        {
            KeyboardControl = InGameScreen.KeyboardControl;
            experience = 0;
            firingSpeed = 0.25f;
            level = 0;
            LevelUp();
            Width = 50;
            Height = 50;
            money = 100;
            leveledUp = false;
            items = new List<Item>();
            lvlUpTimer = 0.0f;

            aaSprite = new AnimatedSprite(texture, 0, 0, Width, Height, 1);
            aaSprite.IsAnimating = true;
            aaSprite.iFrameCount = 11;
            aaSprite.FrameLength = 0.1f;

            overlayTexture = overlay;

            GenerateOverlayColors();

            if (InGameScreen.Rush)
            {
                absolutePosition.X = 2048-25;
                absolutePosition.Y = 2048-25;
            }
            else
            {
                absolutePosition.X = 1109;
                absolutePosition.Y = 3065;
            }
        }

        public bool BuyItem(Item item)
        {
            foreach (Item i in items)
            {
                if (i == item) return false;
            }

            if (item.price > money)
            {
                return false;
            }

            money -= item.price;

            health = Math.Min(maxHealth, health + item.hpRegeneration);

            if (!item.name.Equals("Health Potion"))
            {
                items.Add(item);
            }

            return true;
        }

        public int GetRange()
        {
            int tmp = range;
            foreach (Item i in items)
            {
                tmp += i.range;
            }

            return tmp;// +33;
        }

        public void GetExperienceAndMoney(Creep creep)
        {            
            money += creep.dropMoney;
            experience += creep.dropExp;

            foreach (Item i in items)
            {
                experience += (int)(creep.dropExp * i.expAmplify);
            }

            if (experience >= nextLevel)
            {
                LevelUp();
                leveledUp = true;
            }
        }

        public void LevelUp()
        {
            level++;
            // Next level formula: const*level^2 + const
            nextLevel = 101 * level * level + 91;
            UpdateDmg();
            UpdateHP();
            UpdateRange();
        }

        public float getFiringSpeed()
        {
            float tmp = firingSpeed;
            foreach (Item i in items)
            {
                if (i.fireSpeedAmplify > 0.1f)
                {
                    tmp /= i.fireSpeedAmplify;
                }
            }
            return tmp;
        }

        public int GetBonusDmg()
        {
            int ret = 0;
            foreach (Item i in items)
            {
                ret += i.dmgIncrement;
            }
            return ret;
        }

        public int GetDamage()
        {
            return GetBonusDmg() + (int)baseDamage;
        }

        private void UpdateRange()
        {
            range = (int)(Math.Sqrt((float)(level * 0.8)) * 30) + 100;
        }

        private void UpdateDmg()
        {
            baseDamage = (level) + 3;
        }

        private void UpdateHP()
        {
            /*
            int tmpHP = level * 29 + 100;
            health += tmpHP - (level-1) * 29 - 100;
            maxHealth = tmpHP;
            */

            health += 29;
            maxHealth += 29;
        }

        public int getSpeed()
        {
            int tmp = speed;
            foreach (Item i in items)
            {
                tmp += i.speedIncrement;
            }
            return tmp;
        }

        #region XNA Methods

        public override void Update(GameTime gameTime)
        {
            aaSprite.Update(gameTime);

            fSpeedDelayTimer += (float)gameTime.ElapsedGameTime.TotalSeconds;
            if (fSpeedDelayTimer > fSpeedChangeDelay)
            {
                float tmpX = X, tmpY = Y;
                float multiply = 1;

                if (Convert.ToInt32(KeyboardControl.KeyDown(Keys.W))
                    + Convert.ToInt32(KeyboardControl.KeyDown(Keys.A))
                    + Convert.ToInt32(KeyboardControl.KeyDown(Keys.S))
                    + Convert.ToInt32(KeyboardControl.KeyDown(Keys.D)) > 1)
                {
                    multiply = 0.707f;
                }

                if (KeyboardControl.KeyDown(Keys.S))
                {
                    Y += getSpeed()*multiply;
                    if (fCollisionWithMap() || fCollisionWithBarrack() || fCollisionWithTower())
                    {
                        Y = tmpY;
                    }
                }
                if (KeyboardControl.KeyDown(Keys.W))
                {
                    Y -= getSpeed() * multiply;
                    if (fCollisionWithMap() || fCollisionWithBarrack() || fCollisionWithTower())
                    {
                        Y = tmpY;
                    }
                }
                if (KeyboardControl.KeyDown(Keys.A))
                {
                    X -= getSpeed() * multiply;
                    if (fCollisionWithMap() || fCollisionWithBarrack() || fCollisionWithTower())
                    {
                        X = tmpX;
                    }
                }
                if (KeyboardControl.KeyDown(Keys.D))
                {
                    X += getSpeed() * multiply;
                    if (fCollisionWithMap() || fCollisionWithBarrack() || fCollisionWithTower())
                    {
                        X = tmpX;
                    }
                }

                X = MathHelper.Clamp(X, 0, InGameScreen.map.Width - Width);
                Y = MathHelper.Clamp(Y, 0, InGameScreen.map.Height - Height);

                fSpeedDelayTimer = 0.0f;
            }
        }

        public void Draw(GameTime gameTime, SpriteBatch spriteBatch)
        {
            // Player

            Vector2 v = getDrawVector();
            Vector2 direction = new Vector2(Game1.MouseX - getDrawVector().X-25, Game1.MouseY - getDrawVector().Y-33);
            
            aaSprite.Draw(spriteBatch, (int)v.X+25, (int)v.Y+33, false, (float)Math.Atan2(direction.Y, direction.X) + (float)Math.PI/2, new Vector2(25, 33));

            // Health bar

            spriteBatch.Draw(InGameScreen.healthBlack, new Rectangle((int)v.X, (int)v.Y - 10, Width, 7), Color.Chocolate);
            spriteBatch.Draw(InGameScreen.healthRed, new Rectangle((int)v.X + 1, (int)v.Y - 9, Width - 2, 5), Color.Chocolate);
            spriteBatch.Draw(InGameScreen.healthGreen, new Rectangle((int)v.X + 1, (int)v.Y - 9, (int)((Width - 2) * (health / maxHealth)), 5), Color.Chocolate);

            if (leveledUp)
            {
                lvlUpTimer += (float)gameTime.ElapsedGameTime.TotalSeconds;
                if (lvlUpTimer > 2.0f)
                {
                    lvlUpTimer = 0.0f;
                    leveledUp = false;
                }

                spriteBatch.DrawString(Game1.spriteFont, "LEVEL UP!!!", new Vector2(getDrawVector().X + 65, getDrawVector().Y + 15), Color.White);
            }
        }

        #endregion

        public override void Fire()
        {
            Texture2D bullet = InGameScreen.BulletTexture01;
            if (level >= 5)
                bullet = InGameScreen.BulletTexture02;
            if (level >= 10 || GetBonusDmg() > 0)
                bullet = InGameScreen.BulletTexture03;

            Vector2 position = new Vector2(absolutePosition.X + 25, absolutePosition.Y + 33);
            Vector2 drawVector = getDrawVector();
            Vector2 direction = new Vector2(Game1.MouseX - drawVector.X - 25, Game1.MouseY - drawVector.Y - 33);

            if (direction.Length() < 0.1) return;

            direction.Normalize();

            position += direction * 33;

            Projectile p = new Projectile(position, direction, bullet);
            p.projectileSpeed = 5.0f + InGameScreen.player.getSpeed() - 2.0f;
            p.range = GetRange();
            p.baseDamage = (int)(Math.Sqrt(level) * 5) + GetDamage();
            InGameScreen.projectiles.Add(p);
        }

        public bool fCollisionWithBarrack()
        {

            Vector2 eyeCenter = absolutePosition + new Vector2(25, 33);

            /*Rectangle plrect = new Rectangle((int)getCenter().X -25, (int)getCenter().Y -25, 50, 50);
            foreach(Barrack barrack in InGameScreen.barracks) {
                if (new Rectangle((int)barrack.X, (int)barrack.Y, barrack.Width, barrack.Height).Intersects(plrect)) return true;
            }*/

            foreach (Barrack barrack in InGameScreen.barracks)
            {
                if ((barrack.getCenter() - eyeCenter).Length() < 135 ) return true;
            }

            return false;
        }

        public bool fCollisionWithTower()
        {

            Vector2 eyeCenter = absolutePosition + new Vector2(25, 33);

            /*Rectangle plrect = new Rectangle((int)getCenter().X - 25, (int)getCenter().Y - 25, 50, 50);
            foreach (Tower tower in InGameScreen.towers)
            {
                if (new Rectangle((int)tower.X, (int)tower.Y, tower.Width, tower.Height).Intersects(plrect)) return true;
            }*/

            foreach (Tower tower in InGameScreen.towers)
            {
                if ( (tower.getCenter() - eyeCenter).Length() < 110 ) return true;
            }

            return false;
        }
    }
}
