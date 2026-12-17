<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20261217171655 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Vœux de campagne : période (matin, après-midi, soirée, journée) au lieu des horaires, effectif facultatif.';
    }

    public function up(Schema $schema): void
    {
        // Colonne d'abord facultative, pour convertir les horaires des vœux déjà déposés avant de les supprimer.
        $this->addSql('ALTER TABLE campaign_wish ADD periode VARCHAR(20) DEFAULT NULL, CHANGE expected_attendance expected_attendance INT DEFAULT NULL');
        $this->addSql("UPDATE campaign_wish SET periode = CASE WHEN end_time <= '13:00' THEN 'morning' WHEN start_time >= '18:00' THEN 'evening' WHEN start_time >= '12:00' AND end_time <= '19:00' THEN 'afternoon' ELSE 'full_day' END");
        $this->addSql('ALTER TABLE campaign_wish CHANGE periode periode VARCHAR(20) NOT NULL, DROP start_time, DROP end_time');
    }

    public function down(Schema $schema): void
    {
        // Retour aux horaires : chaque période reprend une plage représentative.
        $this->addSql("ALTER TABLE campaign_wish ADD start_time VARCHAR(5) NOT NULL DEFAULT '08:00', ADD end_time VARCHAR(5) NOT NULL DEFAULT '12:00'");
        $this->addSql("UPDATE campaign_wish SET start_time = CASE periode WHEN 'afternoon' THEN '14:00' WHEN 'evening' THEN '18:00' ELSE '08:00' END, end_time = CASE periode WHEN 'morning' THEN '12:00' WHEN 'afternoon' THEN '18:00' ELSE '22:00' END");
        $this->addSql('UPDATE campaign_wish SET expected_attendance = 1 WHERE expected_attendance IS NULL');
        $this->addSql('ALTER TABLE campaign_wish ALTER start_time DROP DEFAULT, ALTER end_time DROP DEFAULT, DROP periode, CHANGE expected_attendance expected_attendance INT NOT NULL');
    }
}
